(() => {
  document.querySelectorAll('[data-video-src]').forEach((slot) => {
    const source = slot.dataset.videoSrc;
    if (!source) return;
    const video = document.createElement('video');
    video.className = 'tb-video-player';
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.setAttribute('aria-label', 'TeslaBroker video');
    const sourceNode = document.createElement('source');
    sourceNode.src = source;
    sourceNode.type = 'video/mp4';
    video.appendChild(sourceNode);
    const fallback = document.createElement('p');
    fallback.className = 'tb-video-fallback';
    fallback.textContent = 'Your browser cannot play this video. Please download the MP4 to view it.';
    video.appendChild(fallback);
    slot.replaceChildren(video);
  });
})();
