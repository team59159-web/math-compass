import { createInertiaApp } from '@inertiajs/react';

const appName = 'Maths Compass';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    progress: {
        color: '#4B5563',
    },
});
