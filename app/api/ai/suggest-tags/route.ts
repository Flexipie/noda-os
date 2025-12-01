import { NextRequest, NextResponse } from "next/server";
import { suggestTags } from "@/lib/ai/openai";

export const runtime = "nodejs"; // Use Node.js runtime for OpenAI API

export async function POST(request: NextRequest) {
  try {
    // Check if OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "OpenAI API key not configured" },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { title, content } = body;

    // Validate inputs
    if (!title && !content) {
      return NextResponse.json(
        { error: "Title or content is required" },
        { status: 400 }
      );
    }

    // Call OpenAI to suggest tags
    const tags = await suggestTags(title || "", content || "");

    return NextResponse.json({ tags });
  } catch (error) {
    console.error("Error in suggest-tags API:", error);
    return NextResponse.json(
      { error: "Failed to suggest tags" },
      { status: 500 }
    );
  }
}
