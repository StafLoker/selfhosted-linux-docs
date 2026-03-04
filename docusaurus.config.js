// @ts-check
import {themes as prismThemes} from 'prism-react-renderer';

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'Selfhosted Linux Docs',
  tagline: 'Mount your homelab',
  favicon: 'img/favicon.png',

  future: {
    v4: true,
  },

  url: 'https://stafloker.github.io',
  baseUrl: '/selfhosted-linux-docs/',

  organizationName: 'stafloker',
  projectName: 'selfhosted-linux-docs',

  onBrokenLinks: 'throw',

  markdown: {
    mermaid: true,
  },
  themes: ['@docusaurus/theme-mermaid'],

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          sidebarPath: './sidebars.js',
          editUrl: 'https://github.com/stafloker/selfhosted-linux-docs/tree/main/',
        },
        blog: {
          showReadingTime: true,
          feedOptions: {
            type: ['rss', 'atom'],
            xslt: true,
          },
          editUrl: 'https://github.com/stafloker/selfhosted-linux-docs/tree/main/',
          onInlineTags: 'warn',
          onInlineAuthors: 'warn',
          onUntruncatedBlogPosts: 'warn',
        },
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  plugins: [
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'snippets',
        path: 'snippets',
        routeBasePath: 'snippets',
        sidebarPath: './sidebars.js',
        editUrl: 'https://github.com/stafloker/selfhosted-linux-docs/tree/main/',
      },
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      image: 'img/favicon.png',
      colorMode: {
        respectPrefersColorScheme: true,
      },
      navbar: {
        title: 'Selfhosted Linux Docs',
        logo: {
          alt: 'Selfhosted Linux Docs Logo',
          src: 'img/favicon.png',
        },
        items: [
          {
            type: 'docSidebar',
            sidebarId: 'tutorialSidebar',
            position: 'left',
            label: 'Docs',
          },
          {
            to: '/snippets/intro',
            position: 'left',
            label: 'Snippets',
          },
          {
            to: '/blog',
            label: 'Blog',
            position: 'left',
          },
          {
            href: 'https://github.com/stafloker/selfhosted-linux-docs',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Docs',
            items: [
              {label: 'Docs', to: '/docs/intro'},
              {label: 'Snippets', to: '/snippets/intro'},
            ],
          },
          {
            title: 'More',
            items: [
              {label: 'Blog', to: '/blog'},
              {
                label: 'GitHub',
                href: 'https://github.com/stafloker/selfhosted-linux-docs',
              },
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} Stafloker. Built with Docusaurus.`,
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.dracula,
      },
    }),
};

export default config;
