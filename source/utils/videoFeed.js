// Builds a thumbnail URL from an existing Cloudinary video URL
// (used for videos uploaded before thumbnails were generated).
function thumbnailFromVideoUrl(videoUrl) {
  if (!videoUrl || !videoUrl.includes('/video/upload/')) return undefined;
  return videoUrl
    .replace('/video/upload/', '/video/upload/so_2,w_640,h_360,c_fill/')
    .replace(/\.[a-z0-9]+$/i, '.jpg');
}

// Prepares a video for public lists: removes the video URL (watching requires login)
// and fills in a thumbnail when one is missing.
function toPublicVideo({ videoUrl, ...video }) {
  return { ...video, thumbnail: video.thumbnail || thumbnailFromVideoUrl(videoUrl) };
}

// Escapes user input before it is used inside a regular expression.
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = { thumbnailFromVideoUrl, toPublicVideo, escapeRegex };
