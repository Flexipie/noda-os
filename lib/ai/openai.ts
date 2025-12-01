import OpenAI from "openai";

// Initialize OpenAI client
// The API key is loaded from OPENAI_API_KEY environment variable
export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// System prompt for tag suggestion
const TAG_SUGGESTION_SYSTEM_PROMPT = `You are a helpful assistant that suggests relevant tags for notes and documents.
Given a title and content, suggest 3-5 relevant, concise tags that capture the main topics, themes, or categories.
Tags should be:
- Single words or short phrases (1-3 words max)
- Lowercase
- Relevant and descriptive
- Not duplicates of words already in the title

Return only the tags as a JSON array of strings, nothing else.`;

/**
 * Suggests tags for a note based on its title and content
 */
export async function suggestTags(title: string, content: string): Promise<string[]> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: TAG_SUGGESTION_SYSTEM_PROMPT,
        },
        {
          role: "user",
          content: `Title: ${title}\n\nContent: ${content.slice(0, 2000)}`, // Limit content to 2000 chars
        },
      ],
      temperature: 0.7,
      max_tokens: 100,
      response_format: { type: "json_object" },
    });

    const result = response.choices[0]?.message?.content;
    if (!result) {
      throw new Error("No response from OpenAI");
    }

    // Parse the JSON response
    const parsed = JSON.parse(result);

    // Handle different possible response formats
    if (Array.isArray(parsed)) {
      return parsed;
    } else if (parsed.tags && Array.isArray(parsed.tags)) {
      return parsed.tags;
    } else {
      // If we get an object with values, try to extract tag-like strings
      return Object.values(parsed).filter(
        (v): v is string => typeof v === "string"
      );
    }
  } catch (error) {
    console.error("Error suggesting tags with OpenAI:", error);
    throw error;
  }
}
