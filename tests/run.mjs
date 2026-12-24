import {spawnSync} from "node:child_process";
for(const file of ["tests/portfolio.test.mjs","tests/studio-auth.test.mjs","tests/studio-runtime.test.mjs","tests/seo.test.mjs","tests/video-frame.test.mjs","tests/preview-video.test.mjs","tests/client-preview.test.mjs","tests/client-film-updates.test.mjs","tests/production.test.mjs","tests/photo-focus.test.mjs","tests/testimonials.test.mjs","tests/reviews.test.mjs","tests/reviews-editor.test.mjs"]){
  const result=spawnSync(process.execPath,[file],{stdio:"inherit"});
  if(result.error)throw result.error;
  if(result.status!==0)process.exit(result.status||1);
}
