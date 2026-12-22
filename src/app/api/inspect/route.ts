import { NextResponse } from "next/server";
import { z } from "zod";
import { evaluateToolCall } from "@/lib/leash-it/engine";
import { AgentPolicySchema, ToolCallEventSchema } from "@/lib/leash-it/types";

const InspectRequestSchema = z.object({
  event: ToolCallEventSchema,
  policy: AgentPolicySchema.optional(),
  skipRegistryLookup: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = InspectRequestSchema.safeParse(body);

    if (!parsed.success) {
      const failClosed = await evaluateToolCall(body);
      return NextResponse.json(
        {
          verdict: failClosed,
          validationError: "Malformed payload — blocked fail-closed.",
        },
        { status: 400 }
      );
    }

    const verdict = await evaluateToolCall(parsed.data.event, {
      policy: parsed.data.policy,
      skipRegistryLookup: parsed.data.skipRegistryLookup,
    });

    return NextResponse.json({ verdict });
  } catch {
    const failClosed = await evaluateToolCall(null);
    return NextResponse.json(
      {
        verdict: failClosed,
        validationError: "Invalid JSON request — blocked fail-closed.",
      },
      { status: 400 }
    );
  }
}
