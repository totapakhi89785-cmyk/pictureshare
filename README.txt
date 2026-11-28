MOMENTS — VERCEL + GOOGLE DRIVE (8 MB CHUNKED UPLOAD)

This version uploads original image bytes in 256 KiB chunks through a Vercel API route to Google Apps Script, which sends the chunks to a Google Drive resumable upload session. This avoids sending one 8 MB request through a Vercel Function.

IMPORTANT:
1. Replace the old starter files in the GitHub repository with these files.
2. Replace the Apps Script project's Code.gs with the accompanying Moments-Code.gs.
3. Keep the existing Script Properties:
   DRIVE_FOLDER_ID
   ADMIN_PASSWORD
4. Ensure the existing hourly trigger still targets deleteExpiredPhotos_.
5. Deploy the Apps Script Web App as a NEW VERSION, Execute as Me, access Anyone.
6. In Vercel Project > Settings > Environment Variables add:
   Name: GAS_WEB_APP_URL
   Value: the deployed Apps Script Web App URL (ending /exec)
7. Redeploy the Vercel project after setting the environment variable.

Upload limit: 8 MB per image. The image is not resized or compressed.
Storage: Google Drive.
