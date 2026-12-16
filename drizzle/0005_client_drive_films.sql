-- Import the four client-supplied Drive films once. Existing projects and edits are preserved.
--> statement-breakpoint
UPDATE projects SET position=position+4 WHERE id NOT IN ('asw-recap','payf-2026-highlights','nsitf-film','aminu-wedding-film') AND EXISTS (SELECT 1 FROM studio_settings WHERE key='profile' AND json_extract(value,'$.domain')='terseerugoh.com');
--> statement-breakpoint
INSERT OR IGNORE INTO projects (id,title,category,description,location,year,cover,images,videos,film_previews,published,position,demo,accessibility) SELECT 'asw-recap','ASW Recap','Conferences','','','','','[]','["https://drive.google.com/file/d/1FNKju9x8pzJCRCBwt7IWngJhCmtIp1gM/preview"]','{}','1','0','0','{}' WHERE EXISTS (SELECT 1 FROM studio_settings WHERE key='profile' AND json_extract(value,'$.domain')='terseerugoh.com');
--> statement-breakpoint
INSERT OR IGNORE INTO projects (id,title,category,description,location,year,cover,images,videos,film_previews,published,position,demo,accessibility) SELECT 'payf-2026-highlights','PAYF 2026 Highlights','Conferences','','','2026','','[]','["https://drive.google.com/file/d/1H0ZU723TGLEZQ2vZrjhcNVi50BzRVdxj/preview"]','{}','1','1','0','{}' WHERE EXISTS (SELECT 1 FROM studio_settings WHERE key='profile' AND json_extract(value,'$.domain')='terseerugoh.com');
--> statement-breakpoint
INSERT OR IGNORE INTO projects (id,title,category,description,location,year,cover,images,videos,film_previews,published,position,demo,accessibility) SELECT 'nsitf-film','NSITF','Conferences','','','','','[]','["https://drive.google.com/file/d/1WJTfqthdODitWq-KYQcjqjLSK_pf978f/preview"]','{}','1','2','0','{}' WHERE EXISTS (SELECT 1 FROM studio_settings WHERE key='profile' AND json_extract(value,'$.domain')='terseerugoh.com');
--> statement-breakpoint
INSERT OR IGNORE INTO projects (id,title,category,description,location,year,cover,images,videos,film_previews,published,position,demo,accessibility) SELECT 'aminu-wedding-film','Aminu Post','Weddings','','','','','[]','["https://drive.google.com/file/d/1I5Rfy1oIZW-2n2nLzzyJUekwByIY3dXf/preview"]','{}','1','3','0','{}' WHERE EXISTS (SELECT 1 FROM studio_settings WHERE key='profile' AND json_extract(value,'$.domain')='terseerugoh.com');
--> statement-breakpoint
-- Preserve the existing stock showreel preview while the actual showreel is still pending.
--> statement-breakpoint
UPDATE studio_settings SET value=json_set(value,'$.showreelPreview','/videos/showreel-preview.mp4') WHERE key='profile' AND json_extract(value,'$.domain')='terseerugoh.com' AND json_extract(value,'$.showreelUrl')='https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:7444369047179124736?compact=1' AND COALESCE(json_extract(value,'$.showreelPreview'),'')='';
