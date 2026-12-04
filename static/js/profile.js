var on = addEventListener,
	$ = function(q) {
		return document.querySelector(q)
	},
	$$ = function(q) {
		return document.querySelectorAll(q)
	},
	$body = document.body,
	trigger = function(t) {
		dispatchEvent(new Event(t));
	};
on('load', function() {

	// If recipe url, load recipe directly
	if (window.location.hash.includes("-recipe")) {
		var recipe_slug = window.location.hash.replace("-recipe", "").substring(1);

		// Show spinner immediately in the recipe-detail section
		var spinner = document.getElementById("recipe-loading-spinner");
		if (spinner) spinner.style.display = "block";

		// Load right away if the recipe is cached; otherwise wait for fresh data from loadRecipes
		var cached = JSON.parse(localStorage.getItem('recipes') || '[]');
		var match = cached.find(function(r) { return r.slug === recipe_slug; });
		if (match) loadRecipe(match.uid);
		else if (window._recipesLoaded) showRecipeBySlug(recipe_slug, cached);
		else window._pendingRecipeSlug = recipe_slug;
	}

	setTimeout(function() {
		$body.className = $body.className.replace(/\bis-loading\b/, 'is-playing');
		setTimeout(function() {
			$body.className = $body.className.replace(/\bis-playing\b/, 'is-ready');
		}, 1000);
	}, 100);
});
(function() {
	var initialSection, initialScrollPoint, initialId, h, e, ee, k, sectionIdFor, anchorFor, locked = false,
		initialized = false,
		doScrollTop = function() {
			scrollTo(0, 0);
		},
		doScroll = function(e, instant) {
			var pos;
			switch (e.dataset.scrollBehavior ? e.dataset.scrollBehavior : 'default') {
				case 'default':
				default:
					pos = e.offsetTop;
					break;
				case 'center':
					if (e.offsetHeight < window.innerHeight) pos = e.offsetTop - ((window.innerHeight - e.offsetHeight) / 2);
					else pos = e.offsetTop;
					break;
				case 'previous':
					if (e.previousElementSibling) pos = e.previousElementSibling.offsetTop + e.previousElementSibling.offsetHeight;
					else pos = e.offsetTop;
					break;
				case 'anchor':
					// In-page anchor nested inside a section: use its page position, honoring CSS scroll-margin-top
					pos = e.getBoundingClientRect().top + window.pageYOffset - (parseFloat(getComputedStyle(e).scrollMarginTop) || 0);
					break;
			}
			if ('scrollBehavior' in $body.style && initialized && !instant) scrollTo({
				behavior: 'smooth',
				left: 0,
				top: pos
			});
			else scrollTo(0, pos);
		};
	if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
	// Recipe permalinks (e.g. #cheddar-apple-crumble-recipe) all resolve to the single recipe-detail section
	// Recipe band anchors (e.g. #meals_bestof_header) resolve to the recipes section, then scroll to the anchor
	// Recipe searches (e.g. #recipes?q=campari) resolve to the recipes section
	sectionIdFor = function(hash) {
		if (hash) hash = hash.split('?')[0];
		if (hash && /-recipe$/.test(hash)) return 'recipe-detail';
		if (hash && /_header$/.test(hash)) return 'recipes';
		return hash ? hash : 'home';
	};
	// Any other spot inside a section (e.g. #sheep-camp), matched by id or <a name>
	anchorFor = function(hash) {
		var el = hash && (document.getElementById(hash) || document.getElementsByName(hash)[0]);
		if (!el || el.tagName === 'SECTION' || !el.closest('section')) return null;
		el.dataset.scrollBehavior = 'anchor';
		return el;
	};
	// Re-scroll to a recipe band anchor once the recipe grids have rendered (called from loadRecipes)
	window.scrollToRecipeAnchor = function() {
		var h = location.hash ? location.hash.substring(1) : null,
			el = anchorFor(h),
			section = $('#recipes-section');
		if (el && section.contains(el) && !section.classList.contains('inactive')) doScroll(el, true);
	};
	h = location.hash ? location.hash.substring(1) : null;
	if (e = $('[data-scroll-id="' + h + '"]')) {
		initialScrollPoint = e;
		initialSection = initialScrollPoint.parentElement;
		initialId = initialSection.id;
	} else if (e = $('#' + sectionIdFor(h) + '-section')) {
		initialScrollPoint = anchorFor(h);
		initialSection = e;
		initialId = initialSection.id;
	} else if (e = anchorFor(h)) {
		initialScrollPoint = e;
		initialSection = e.closest('section');
		initialId = initialSection.id;
	/* Unknown anchors will redirect to the recipes section */
	} else {
		initialScrollPoint = null;
		initialSection = $('#recipes-section');
		initialId = 'recipes-section';
	}
	ee = $$('section:not([id="' + initialId + '"])');
	for (k = 0; k < ee.length; k++) {
		ee[k].className = 'inactive';
		ee[k].style.display = 'none';
	}
	initialSection.classList.add('active');
	doScrollTop();
	on('load', function() {
		if (initialScrollPoint) doScroll(initialScrollPoint);
		initialized = true;
	});
	on('hashchange', function(event) {
		var section, scrollPoint, id, sectionHeight, currentSection, currentSectionHeight, h, e, ee, k;
		if (locked) return false;
		h = location.hash ? location.hash.substring(1) : null;
		if (e = $('[data-scroll-id="' + h + '"]')) {
			scrollPoint = e;
			section = scrollPoint.parentElement;
			id = section.id;
		} else if (e = $('#' + sectionIdFor(h) + '-section')) {
			scrollPoint = anchorFor(h);
			section = e;
			id = section.id;
		} else if (e = anchorFor(h)) {
			scrollPoint = e;
			section = e.closest('section');
			id = section.id;
		} else return false;
		if (!section) return false;
		if (!section.classList.contains('inactive')) {
			if (scrollPoint) doScroll(scrollPoint);
			else doScrollTop();
			return false;
		} else {
			locked = true;
			if (location.hash == '#home') history.replaceState(null, null, '#');
			currentSection = $('section:not(.inactive)');
			if (currentSection) {
				currentSectionHeight = currentSection.offsetHeight;
				currentSection.classList.add('inactive');
				setTimeout(function() {
					currentSection.style.display = 'none';
					currentSection.classList.remove('active');
				}, 250);
			}
			setTimeout(function() {
				section.style.display = '';
				trigger('resize');
				doScrollTop();
				sectionHeight = section.offsetHeight;
				if (sectionHeight > currentSectionHeight) {
					section.style.maxHeight = currentSectionHeight + 'px';
					section.style.minHeight = '0';
				} else {
					section.style.maxHeight = '';
					section.style.minHeight = currentSectionHeight + 'px';
				}
				setTimeout(function() {
					section.classList.remove('inactive');
					section.classList.add('active');
					section.style.minHeight = sectionHeight + 'px';
					section.style.maxHeight = sectionHeight + 'px';
					setTimeout(function() {
						section.style.transition = 'none';
						section.style.minHeight = '';
						section.style.maxHeight = '';
						if (scrollPoint) doScroll(scrollPoint, true);
						setTimeout(function() {
							section.style.transition = '';
							locked = false;
						}, 75);
					}, 500);
				}, 75);
			}, 250);
		}
		return false;
	});
	on('click', function(event) {
		var t = event.target;

		if (t.tagName == 'IMG' && t.parentElement && t.parentElement.tagName == 'A') t = t.parentElement;
		if (t.tagName == 'A' && t.getAttribute('href').substr(0, 1) == '#' && t.hash == window.location.hash) {
			event.preventDefault();
			history.replaceState(undefined, undefined, '#');
			location.replace(t.hash);
		}
	});
})();
function toggleShowEmail() {
    var x = document.getElementById("emailDiv");
    if (x.style.display === "none") {
        x.style.display = "block";
    } else {
        x.style.display = "none";
    }
}
