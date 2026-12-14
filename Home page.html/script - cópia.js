/* ===== CARROSSEL SUPERIOR ===== */
(function initHeroCarousel() {
  const track = document.getElementById("carouselTrack");
  if (!track) return;

  const slides = Array.from(track.children);
  if (!slides.length) return;

  const prevBtn = document.getElementById("prevSlide");
  const nextBtn = document.getElementById("nextSlide");
  const dotsContainer = document.getElementById("carouselDots");

  let currentIndex = 0;
  let autoPlayId = null;
  const INTERVAL_MS = 4500;

  function renderDots() {
    if (!dotsContainer) return;
    dotsContainer.innerHTML = "";

    slides.forEach((_, index) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("aria-label", `Ir para foto ${index + 1}`);
      if (index === currentIndex) dot.classList.add("active");

      dot.addEventListener("click", () => {
        goToSlide(index);
        restartAutoPlay();
      });

      dotsContainer.appendChild(dot);
    });
  }

  function updateDots() {
    if (!dotsContainer) return;
    const dots = Array.from(dotsContainer.children);
    dots.forEach((dot, index) => {
      dot.classList.toggle("active", index === currentIndex);
    });
  }

  function goToSlide(index) {
    currentIndex = (index + slides.length) % slides.length;
    track.style.transform = `translateX(-${currentIndex * 100}%)`;
    updateDots();
  }

  function nextSlide() {
    goToSlide(currentIndex + 1);
  }

  function prevSlide() {
    goToSlide(currentIndex - 1);
  }

  function startAutoPlay() {
    stopAutoPlay();
    autoPlayId = setInterval(nextSlide, INTERVAL_MS);
  }

  function stopAutoPlay() {
    if (autoPlayId !== null) {
      clearInterval(autoPlayId);
      autoPlayId = null;
    }
  }

  function restartAutoPlay() {
    startAutoPlay();
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      nextSlide();
      restartAutoPlay();
    });
  }

  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      prevSlide();
      restartAutoPlay();
    });
  }

  const carouselWrapper = track.closest(".hero-carousel") || track.parentElement;
  if (carouselWrapper) {
    carouselWrapper.addEventListener("mouseenter", stopAutoPlay);
    carouselWrapper.addEventListener("mouseleave", startAutoPlay);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopAutoPlay();
    } else {
      startAutoPlay();
    }
  });

  renderDots();
  goToSlide(0);
  startAutoPlay();
})();