import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

export function MathMarkdown({ content }: { content: string }) {
  if (!content.trim()) {
    return <div className="text-sm text-muted-foreground">暂无内容</div>;
  }
  return (
    <article className="prose prose-invert max-w-none prose-headings:mb-3 prose-p:my-2">
      <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
        {content}
      </ReactMarkdown>
    </article>
  );
}

