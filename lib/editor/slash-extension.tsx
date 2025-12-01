/**
 * Slash command extension for Tiptap
 * Triggers when user types "/" in the editor
 */

import { Extension } from "@tiptap/core";
import { ReactRenderer } from "@tiptap/react";
import Suggestion, { SuggestionOptions } from "@tiptap/suggestion";
import { SlashMenu, SlashMenuRef } from "@/components/editor/SlashMenu";
import { filterCommands, SlashCommand } from "./slash-commands";
import tippy, { Instance as TippyInstance } from "tippy.js";

export const SlashExtension = Extension.create({
  name: "slash-commands",

  addOptions() {
    return {
      suggestion: {
        char: "/",
        startOfLine: false,
        command: ({ editor, range, props }: any) => {
          props.command({ editor, range });
        },
      },
    };
  },

  addProseMirrorPlugins() {
    return [
      Suggestion({
        editor: this.editor,
        ...this.options.suggestion,
      } as SuggestionOptions),
    ];
  },
});

// Suggestion configuration
export const getSuggestionConfig = () => ({
  items: ({ query }: { query: string }) => {
    return filterCommands(query);
  },

  render: () => {
    let component: ReactRenderer<SlashMenuRef> | undefined;
    let popup: TippyInstance[] | undefined;

    return {
      onStart: (props: any) => {
        component = new ReactRenderer(SlashMenu, {
          props: {
            items: props.items,
            command: (item: SlashCommand) => {
              item.command(props.editor);
              // Delete the "/" trigger character and any query text
              props.editor
                .chain()
                .focus()
                .deleteRange({ from: props.range.from, to: props.range.to })
                .run();
            },
          },
          editor: props.editor,
        });

        if (!props.clientRect) {
          return;
        }

        popup = tippy("body", {
          getReferenceClientRect: props.clientRect,
          appendTo: () => document.body,
          content: component.element,
          showOnCreate: true,
          interactive: true,
          trigger: "manual",
          placement: "bottom-start",
        });
      },

      onUpdate(props: any) {
        component?.updateProps({
          items: props.items,
          command: (item: SlashCommand) => {
            item.command(props.editor);
            // Delete the "/" trigger character and any query text
            props.editor
              .chain()
              .focus()
              .deleteRange({ from: props.range.from, to: props.range.to })
              .run();
          },
        });

        if (!props.clientRect) {
          return;
        }

        popup?.[0]?.setProps({
          getReferenceClientRect: props.clientRect,
        });
      },

      onKeyDown(props: any) {
        if (props.event.key === "Escape") {
          popup?.[0]?.hide();
          return true;
        }

        // @ts-ignore - component ref typing
        return component?.ref?.onKeyDown(props.event) || false;
      },

      onExit() {
        popup?.[0]?.destroy();
        component?.destroy();
      },
    };
  },
});
