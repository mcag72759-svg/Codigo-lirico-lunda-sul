"use client";

import { useId, useState } from "react";

const PREVIEW_LENGTH = 220;

export function PostBody({ body }: { body: string }) {
  const [expanded, setExpanded] = useState(false);
  const contentId = useId();
  const canCollapse = body.length > PREVIEW_LENGTH;

  if (!canCollapse) {
    return <p className="post-body">{body}</p>;
  }

  return (
    <div className="post-body-wrap">
      <p
        className={expanded ? "post-body" : "post-body post-body-collapsed"}
        id={contentId}
      >
        {body}
      </p>
      <button
        type="button"
        className="post-expand-button"
        aria-expanded={expanded}
        aria-controls={contentId}
        onClick={() => setExpanded((current) => !current)}
      >
        {expanded ? "Ver menos" : "Ver mais"}
      </button>
    </div>
  );
}
