import Link from "@tiptap/extension-link";
import { insertLink } from "./links";

export const EditorLink = Link.extend({
  addKeyboardShortcuts() {
    return {
      "Mod-k": () => {
        insertLink(this.editor);
        return true;
      },
    };
  },
});
