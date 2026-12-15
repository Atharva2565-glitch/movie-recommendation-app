(function () {
    "use strict";

    var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var navbar = document.getElementById("navbar");
    var menuButton = document.querySelector(".menu-toggle");
    var navLinks = document.querySelector(".nav-links");

    function updateNavbar() {
        if (navbar) navbar.classList.toggle("scrolled", window.scrollY > 24);
    }

    window.addEventListener("scroll", updateNavbar, { passive: true });
    updateNavbar();

    if (menuButton && navLinks) {
        menuButton.addEventListener("click", function () {
            var open = navLinks.classList.toggle("active");
            menuButton.setAttribute("aria-expanded", String(open));
            menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
        });

        navLinks.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", function () {
                navLinks.classList.remove("active");
                menuButton.setAttribute("aria-expanded", "false");
                menuButton.setAttribute("aria-label", "Open navigation");
            });
        });
    }

    var slides = Array.prototype.slice.call(document.querySelectorAll(".hero-slide"));
    var dotsWrap = document.getElementById("heroDots");
    var activeSlide = 0;
    var slideTimer;

    function showSlide(index) {
        if (!slides.length) return;
        activeSlide = (index + slides.length) % slides.length;
        slides.forEach(function (slide, position) {
            slide.classList.toggle("active", position === activeSlide);
        });
        if (dotsWrap) {
            Array.prototype.slice.call(dotsWrap.children).forEach(function (dot, position) {
                dot.classList.toggle("active", position === activeSlide);
                dot.setAttribute("aria-current", position === activeSlide ? "true" : "false");
            });
        }
    }

    function restartCarousel() {
        window.clearInterval(slideTimer);
        if (slides.length > 1 && !reducedMotion) {
            slideTimer = window.setInterval(function () { showSlide(activeSlide + 1); }, 6500);
        }
    }

    if (slides.length > 1 && dotsWrap) {
        slides.forEach(function (_, index) {
            var dot = document.createElement("button");
            dot.className = "hero-dot" + (index === 0 ? " active" : "");
            dot.type = "button";
            dot.setAttribute("aria-label", "Show featured movie " + (index + 1));
            dot.setAttribute("aria-current", index === 0 ? "true" : "false");
            dot.addEventListener("click", function () {
                showSlide(index);
                restartCarousel();
            });
            dotsWrap.appendChild(dot);
        });
        restartCarousel();
    }

    document.querySelectorAll(".row-wrapper").forEach(function (wrapper) {
        var row = wrapper.querySelector(".movie-row");
        var left = wrapper.querySelector(".row-arrow.left");
        var right = wrapper.querySelector(".row-arrow.right");
        if (!row || !left || !right) return;

        function amount() { return Math.max(260, Math.round(row.clientWidth * .76)); }
        left.addEventListener("click", function () { row.scrollBy({ left: -amount(), behavior: "smooth" }); });
        right.addEventListener("click", function () { row.scrollBy({ left: amount(), behavior: "smooth" }); });
    });
})();
