import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  type ReactNode,
} from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import { Bold01, Italic01, Heading01, List, Code01 } from "@untitledui/icons";

function OrderedListIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 5h11M10 12h11M10 19h11M3 4l2-1v5M3 12h3l-3 4h3M3 19h3v3H3" />
    </svg>
  );
}

export type MarkdownComposerHandle = {
  getMarkdown: () => string;
  clear: () => void;
  focus: () => void;
};

type Props = {
  initialMarkdown: string;
  disabled: boolean;
  onChange: (markdown: string) => void;
  sendAction: ReactNode;
};

/**
 * Editor visual com atalhos Markdown nativos do Tiptap.
 *
 * É carregado sob demanda ao abrir o chat. O componente pai conserva
 * o rascunho em Markdown, permitindo recolher/reabrir o editor sem perder
 * formatação ou enviar HTML para o backend.
 */
export const MarkdownComposer = forwardRef<MarkdownComposerHandle, Props>(
  function MarkdownComposer(
    { initialMarkdown, disabled, onChange, sendAction },
    ref,
  ) {
    const editor = useEditor({
      extensions: [
        StarterKit.configure({
          link: { openOnClick: false, autolink: false, linkOnPaste: false },
        }),
        Markdown,
        Placeholder.configure({ placeholder: "Pergunte sobre a reforma..." }),
        CharacterCount.configure({ limit: 1800 }),
      ],
      content: initialMarkdown,
      contentType: "markdown",
      immediatelyRender: false,
      editorProps: {
        attributes: {
          role: "textbox",
          "aria-label": "Mensagem para o Reforminha",
          "aria-multiline": "true",
          "aria-describedby": "reforminha-editor-help",
          spellcheck: "true",
          class: "chat-md-input",
        },
      },
      onUpdate: ({ editor: current }) => onChange(current.getMarkdown()),
    });

    // A instância do editor não provoca re-render a cada transação.
    // Observar o estado do ProseMirror atualiza os botões imediatamente após
    // clicar, trocar a seleção ou entrar/sair de um trecho formatado.
    const formatting = useEditorState({
      editor,
      selector: ({ editor: current }) => ({
        bold: current?.isActive("bold") ?? false,
        italic: current?.isActive("italic") ?? false,
        heading: current?.isActive("heading", { level: 2 }) ?? false,
        bulletList: current?.isActive("bulletList") ?? false,
        orderedList: current?.isActive("orderedList") ?? false,
        code: current?.isActive("code") ?? false,
      }),
    });

    useEffect(() => {
      editor?.setEditable(!disabled);
    }, [editor, disabled]);

    useEffect(() => {
      editor?.commands.focus();
    }, [editor]);

    useImperativeHandle(
      ref,
      () => ({
        getMarkdown: () => editor?.getMarkdown() ?? "",
        clear: () => {
          editor?.commands.clearContent();
        },
        focus: () => {
          editor?.commands.focus();
        },
      }),
      [editor],
    );

    const controls = [
      {
        label: "Negrito",
        title: "Negrito (Ctrl+B)",
        Icon: Bold01,
        active: formatting?.bold,
        action: () => editor?.chain().focus().toggleBold().run(),
      },
      {
        label: "Itálico",
        title: "Itálico (Ctrl+I)",
        Icon: Italic01,
        active: formatting?.italic,
        action: () => editor?.chain().focus().toggleItalic().run(),
      },
      {
        label: "Título",
        title: "Título de seção",
        Icon: Heading01,
        active: formatting?.heading,
        action: () => editor?.chain().focus().toggleHeading({ level: 2 }).run(),
      },
      {
        label: "Lista com marcadores",
        title: "Lista com marcadores",
        Icon: List,
        active: formatting?.bulletList,
        action: () => editor?.chain().focus().toggleBulletList().run(),
      },
      {
        label: "Lista numerada",
        title: "Lista numerada",
        Icon: OrderedListIcon,
        active: formatting?.orderedList,
        action: () => editor?.chain().focus().toggleOrderedList().run(),
      },
      {
        label: "Código",
        title: "Código",
        Icon: Code01,
        active: formatting?.code,
        action: () => editor?.chain().focus().toggleCode().run(),
      },
    ];

    return (
      <div className="chat-md-composer min-w-0 w-full rounded-xl border border-line-strong bg-white focus-within:outline-2 focus-within:outline-accent">
        <EditorContent
          editor={editor}
          className="max-h-28 min-h-16 overflow-y-auto overflow-x-hidden rounded-t-xl"
        />
        <div className="flex items-center justify-between gap-2 border-t border-line px-2 py-1.5">
          <div
            role="toolbar"
            aria-label="Formatar mensagem"
            className="flex min-w-0 flex-wrap items-center gap-0.5"
          >
            {controls.map((button) => (
              <button
                key={button.label}
                type="button"
                title={button.title}
                aria-label={button.label}
                aria-pressed={button.active ?? false}
                disabled={disabled || !editor}
                onMouseDown={(event) => event.preventDefault()}
                onClick={button.action}
                className={
                  "flex size-7 shrink-0 items-center justify-center rounded-md text-xs text-brand hover:bg-soft disabled:opacity-40 " +
                  (button.active ? " bg-soft ring-1 ring-line-strong" : "")
                }
              >
                <button.Icon aria-hidden="true" className="size-4" />
              </button>
            ))}
          </div>
          {sendAction}
        </div>
      </div>
    );
  },
);
