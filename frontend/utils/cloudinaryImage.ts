export function getOptimizedCloudinaryUrl(imageUrl: string, width: number): string {
  if (!imageUrl || !Number.isFinite(width) || width <= 0) return imageUrl;

  try {
    const url = new URL(imageUrl);
    const uploadMarker = "/image/upload/";
    const uploadIndex = url.pathname.indexOf(uploadMarker);

    if (url.hostname !== "res.cloudinary.com" || uploadIndex < 0) return imageUrl;

    const pathAfterUpload = url.pathname.slice(uploadIndex + uploadMarker.length);
    const firstPathSegment = pathAfterUpload.split("/")[0];
    if (/^(?:f_|q_|w_|c_)/.test(firstPathSegment)) return imageUrl;

    const transformations = `f_auto,q_auto,w_${Math.min(Math.round(width), 2000)},c_limit`;
    url.pathname = `${url.pathname.slice(0, uploadIndex + uploadMarker.length)}${transformations}/${pathAfterUpload}`;
    return url.toString();
  } catch {
    return imageUrl;
  }
}