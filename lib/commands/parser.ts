import { commandPatterns, ParsedCommand } from "./patterns";

/**
 * Parse a natural language command string into a structured command
 */
export function parseCommand(input: string): ParsedCommand | null {
  const trimmedInput = input.trim();

  if (!trimmedInput) {
    return null;
  }

  // Try each pattern in order
  for (const { pattern, parse } of commandPatterns) {
    const match = trimmedInput.match(pattern);
    if (match) {
      try {
        const parsed = parse(match);
        console.log("[Parser] Input:", trimmedInput);
        console.log("[Parser] Parsed command:", JSON.stringify(parsed, null, 2));
        return parsed;
      } catch (error) {
        console.error("Error parsing command:", error);
        continue;
      }
    }
  }

  // No pattern matched
  return null;
}

/**
 * Get suggestions for partial command input
 */
export function getCommandSuggestions(input: string): string[] {
  const trimmedInput = input.trim().toLowerCase();

  if (!trimmedInput) {
    // Show common commands when empty
    return [
      "create note",
      "create todo",
      "create folder",
      "go to",
      "delete",
      "archive",
    ];
  }

  const suggestions: string[] = [];

  // Match against pattern examples
  commandPatterns.forEach(({ examples }) => {
    examples.forEach((example) => {
      if (example.toLowerCase().startsWith(trimmedInput)) {
        suggestions.push(example);
      }
    });
  });

  return suggestions.slice(0, 10); // Limit to 10 suggestions
}

/**
 * Validate a parsed command
 */
export function validateCommand(command: ParsedCommand): {
  valid: boolean;
  error?: string;
} {
  // Basic validation
  if (!command.action) {
    return { valid: false, error: "No action specified" };
  }

  // Action-specific validation
  switch (command.action) {
    case "create":
      if (!command.type) {
        return { valid: false, error: "No type specified for create" };
      }
      break;

    case "delete":
    case "archive":
    case "move":
    case "tag":
      if (!command.target) {
        return { valid: false, error: `No target specified for ${command.action}` };
      }
      break;

    case "navigate":
      if (!command.location || command.location.length === 0) {
        return { valid: false, error: "No location specified for navigation" };
      }
      break;

    case "move":
      if (!command.destination || command.destination.length === 0) {
        return { valid: false, error: "No destination specified for move" };
      }
      break;

    case "tag":
      if (!command.tags || command.tags.length === 0) {
        return { valid: false, error: "No tags specified" };
      }
      break;
  }

  return { valid: true };
}
