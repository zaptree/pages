// Favorite recipes, saved in localStorage as an array of recipe ids.
// window.Favorites.ids is reactive, so components update when it changes.
(function () {
    const STORAGE_KEY = 'dos2db_favorite_recipes';

    function load() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
            if (Array.isArray(saved)) return saved.filter(id => Number.isInteger(id));
        } catch (e) { /* missing or invalid: start empty */ }
        return [];
    }

    const ids = Vue.reactive(load());
    const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));

    window.Favorites = {
        ids,
        isFavorite: id => ids.includes(id),
        toggle(id) {
            const i = ids.indexOf(id);
            if (i >= 0) ids.splice(i, 1); else ids.push(id);
            save();
        }
    };
})();
