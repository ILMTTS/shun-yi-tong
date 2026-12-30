if ('IntersectionObserver' in window && matchMedia('(prefers-reduced-motion:no-preference)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('arrive');
      observer.unobserve(entry.target);
    }
  });
  document.querySelectorAll('.series-index a,.home-story,.home-service,.home-examples,.signature,.related,.chapter-photo,.about-lead,.intro h1,.product-summary h1').forEach(el => observer.observe(el));
}
