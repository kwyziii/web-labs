(function () {
  const burgerBtn = document.getElementById('burgerBtn');
  const labsMenu = document.getElementById('labsMenu');

  if (!burgerBtn || !labsMenu) return;

  burgerBtn.addEventListener('click', function (event) {
    event.stopPropagation();
    burgerBtn.classList.toggle('header__burger-button--active');
    labsMenu.classList.toggle('labs-menu--open');
  });

  document.addEventListener('click', function (event) {
    if (!labsMenu.contains(event.target) && !burgerBtn.contains(event.target)) {
      burgerBtn.classList.remove('header__burger-button--active');
      labsMenu.classList.remove('labs-menu--open');
    }
  });
})();