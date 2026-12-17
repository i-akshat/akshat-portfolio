import React from "react";

const screens = {
  redquill: (
    <>
      <div className="preview-toolbar">
        <span className="preview-brand"><i /> REDQUILL</span>
        <span className="preview-chip">LOCAL REVIEW</span>
      </div>
      <div className="review-screen">
        <div className="review-sidebar">
          <span className="preview-overline">ANALYSIS</span>
          <b><i /> 4 findings</b>
          <b><i /> 2 suggestions</b>
          <b><i /> 0 uploads</b>
        </div>
        <div className="code-window">
          <span className="code-lights"><i /><i /><i /></span>
          <span><em>01</em> <b>function</b> reviewCode(source) {"{"}</span>
          <span><em>02</em> &nbsp; <b>const</b> result = parse(source);</span>
          <span><em>03</em> &nbsp; <i>← checks stay in your browser</i></span>
          <span><em>04</em> &nbsp; <b>return</b> explain(result);</span>
          <span><em>05</em> {"}"}</span>
        </div>
      </div>
    </>
  ),
  xenolex: (
    <>
      <div className="preview-toolbar">
        <span className="preview-brand"><i /> XENOLEX</span>
        <span className="preview-chip">WORD · WORLD</span>
      </div>
      <div className="translate-screen">
        <div className="translate-pane">
          <span className="preview-overline">ENGLISH <b>⌄</b></span>
          <strong>Every idea<br />has a language.</strong>
          <span className="translate-note">A small phrase, a whole new world.</span>
        </div>
        <span className="translate-swap">↗</span>
        <div className="translate-pane translate-output">
          <span className="preview-overline">ESPAÑOL <b>⌄</b></span>
          <strong>Cada idea<br />tiene su voz.</strong>
          <span className="translate-note">Translation, with room to breathe.</span>
        </div>
      </div>
    </>
  ),
  sovereignty: (
    <>
      <div className="preview-toolbar">
        <span className="preview-brand"><i /> SOVEREIGNTY</span>
        <span className="preview-chip">PRIVATE BY DESIGN</span>
      </div>
      <div className="diary-screen">
        <div className="diary-rail"><i /><i /><i /><i /></div>
        <div className="diary-page">
          <span className="preview-overline">MONDAY · 08:42</span>
          <strong>A place for<br /><em>the thoughts<br />that stay.</em></strong>
          <span className="diary-rule" />
          <span className="diary-scribble">private pages · kept close</span>
        </div>
        <div className="diary-orb" />
      </div>
    </>
  ),
};

export default function ProjectPreview({ id }) {
  return (
    <div className={"project-preview preview-" + id} aria-hidden="true">
      <div className="preview-screen">{screens[id]}</div>
      <div className="preview-reflection" />
    </div>
  );
}
