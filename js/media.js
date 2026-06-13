"use strict";

window.SLAYER_MEDIA = (() => {
  const { IMAGE_OVERRIDES } = window.SLAYER_DATA;
  const IMAGE_URL_OVERRIDES = window.SLAYER_IMAGE_URLS || {};
  const {
    escapeHtml,
    fileImageUrl,
    monsterInitials,
    nameImageCandidates,
    toArray,
    unique
  } = window.SLAYER_LOGIC;

  function monsterArt(task, variant = "") {
    const imageUrls = monsterImageUrls(task);
    return `
      <div class="monster-art ${variant}">
        <img
          src="${imageUrls[0]}"
          data-candidates="${escapeHtml(JSON.stringify(imageUrls))}"
          data-candidate-index="0"
          alt="${escapeHtml(task.name)}"
          loading="lazy"
          decoding="async"
          referrerpolicy="no-referrer"
        >
        <span aria-hidden="true">${escapeHtml(monsterInitials(task.name))}</span>
      </div>
    `;
  }

  function bindImageFallbacks(documentRef = document) {
    documentRef.addEventListener("error", handleImageError, true);
  }

  function handleImageError(event) {
    const img = event.target;
    if (!img?.dataset?.candidates) return;
    advanceMonsterImage(img);
  }

  function advanceMonsterImage(img) {
    const candidates = JSON.parse(img.dataset.candidates || "[]");
    const nextIndex = Number(img.dataset.candidateIndex || 0) + 1;
    if (candidates[nextIndex]) {
      img.dataset.candidateIndex = String(nextIndex);
      img.src = candidates[nextIndex];
      return;
    }

    img.parentElement.classList.add("missing");
    img.remove();
  }

  function monsterImageUrls(task) {
    return unique([
      ...toArray(task.imageUrls),
      ...toArray(task.imageUrl),
      ...toArray(IMAGE_URL_OVERRIDES[task.id]),
      ...monsterImageFiles(task).map(fileImageUrl)
    ]);
  }

  function monsterImageFiles(task) {
    return unique([
      ...toArray(task.images),
      ...toArray(task.image),
      ...toArray(IMAGE_OVERRIDES[task.id]),
      `${task.wiki}.png`,
      ...nameImageCandidates(task.name)
    ].filter(Boolean));
  }

  return {
    advanceMonsterImage,
    bindImageFallbacks,
    monsterArt,
    monsterImageUrls
  };
})();
