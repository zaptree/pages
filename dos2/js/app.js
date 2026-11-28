(function () {
    const { createApp, ref, onMounted } = Vue;
    const { createRouter, createWebHashHistory } = VueRouter;

    // Menu entries. Add a page here and a route below to make it appear in the menu.
    const menuItems = [
        { label: 'Home', icon: 'pi pi-home', route: '/' },
        { label: 'Crafting', icon: 'pi pi-hammer', route: '/crafting' },
        { label: 'Favorite Recipes', icon: 'pi pi-star', route: '/favorites' }
    ];

    // Hash history (#/crafting) works when the file is opened from disk.
    // meta.title sets the browser tab title: a string, or a function of the route.
    const SITE_NAME = 'Divinity DB';
    const router = createRouter({
        history: createWebHashHistory(),
        routes: [
            { path: '/', component: Pages.Home, meta: { title: SITE_NAME } },
            { path: '/crafting', component: Pages.Crafting, meta: { title: `Crafting - ${SITE_NAME}` } },
            { path: '/favorites', component: Pages.Favorites, meta: { title: `Favorite Recipes - ${SITE_NAME}` } },
            // Shared favorites link; not in the menu. Uses ?pageTitle= as the tab title when given.
            {
                path: '/exported', component: Pages.Exported,
                meta: { title: route => route.query.pageTitle || `Exported Recipes - ${SITE_NAME}` }
            },
            { path: '/:pathMatch(.*)*', redirect: '/' }
        ]
    });

    router.afterEach(to => {
        const title = to.meta.title;
        document.title = (typeof title === 'function' ? title(to) : title) || SITE_NAME;
    });

    const DARK_CLASS = 'app-dark';
    const DARK_KEY = 'dos2db_dark_mode';
    // Carry over the setting saved under the old key name.
    if (localStorage.getItem(DARK_KEY) === null && localStorage.getItem('divinity-db:dark') !== null) {
        localStorage.setItem(DARK_KEY, localStorage.getItem('divinity-db:dark'));
        localStorage.removeItem('divinity-db:dark');
    }

    const App = {
        setup() {
            const dark = ref(localStorage.getItem(DARK_KEY) === '1');

            function applyDark() {
                document.documentElement.classList.toggle(DARK_CLASS, dark.value);
            }

            function toggleDark() {
                dark.value = !dark.value;
                localStorage.setItem(DARK_KEY, dark.value ? '1' : '0');
                applyDark();
            }

            onMounted(applyDark);

            return { menuItems, dark, toggleDark };
        },
        template: `
            <header class="app-header">
                <Menubar :model="menuItems">
                    <template #start>
                        <router-link to="/" class="app-brand">
                            <i class="pi pi-book"></i> Divinity DB
                        </router-link>
                    </template>
                    <template #item="{ item, props }">
                        <router-link v-if="item.route" :to="item.route" custom v-slot="{ href, navigate, isExactActive }">
                            <a :href="href" v-bind="props.action" @click="navigate"
                               class="app-menu-link" :class="{ 'is-active': isExactActive }">
                                <span :class="item.icon"></span>
                                <span>{{ item.label }}</span>
                            </a>
                        </router-link>
                    </template>
                    <template #end>
                        <Button :icon="dark ? 'pi pi-sun' : 'pi pi-moon'" text rounded
                                :aria-label="dark ? 'Light mode' : 'Dark mode'" @click="toggleDark" />
                    </template>
                </Menubar>
            </header>
            <main class="app-main">
                <router-view />
            </main>
        `
    };

    const app = createApp(App);

    app.use(router);
    app.use(PrimeVue.Config, {
        theme: {
            preset: PrimeUIX.Themes.Aura,
            options: { darkModeSelector: '.' + DARK_CLASS }
        }
    });

    // PrimeVue components used by the pages. Register new ones here.
    ['Button', 'Card', 'Checkbox', 'Column', 'DataTable', 'Dialog', 'IconField', 'InputIcon', 'InputText', 'Menubar', 'Message', 'Tag']
        .forEach(name => app.component(name, PrimeVue[name]));
    app.directive('tooltip', PrimeVue.Tooltip);

    // App components (src/js/components/). Registered globally so they can use each other
    // and themselves (RecipesTable is recursive).
    Object.entries(window.Components || {}).forEach(([name, component]) => app.component(name, component));

    app.mount('#app');
})();
