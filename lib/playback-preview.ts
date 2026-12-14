// Owner-only, explicitly labelled examples; never saved into the client catalogue.
export const playbackExamples={
  instagram:{label:"Instagram",url:"https://www.instagram.com/reel/Dfbu-5yIjzx/",previewClip:undefined},
  linkedin:{label:"LinkedIn",url:"https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:7444369047179124736?compact=1",previewClip:undefined},
  sample:{label:"Autoplay demo",url:"https://www.youtube.com/watch?v=aqz-KE-bpKQ",previewClip:"/videos/showreel-preview.mp4"},
} as const;
export type PlaybackPreviewKey=keyof typeof playbackExamples;
export function isPlaybackPreview(value:unknown):value is PlaybackPreviewKey{return typeof value==="string"&&Object.hasOwn(playbackExamples,value);}
