import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import styles from './index.module.css';

const features = [
  {
    title: 'Infrastructure',
    img: '/selfhosted-linux-docs/img/undraw_server-cluster_7ugi.png',
    description: 'Step-by-step guides for installing and configuring Linux on bare-metal or virtual machines, hardening SSH, setting up firewalls, and keeping your server up to date.',
  },
  {
    title: 'Auth & Backups',
    img: '/selfhosted-linux-docs/img/undraw_personal-data_a1n8.png',
    description: 'Keep your services safe with key-based authentication, Fail2Ban, and two-factor auth. Never lose data again with automated backups using Restic, rsync, and off-site storage.',
  },
  {
    title: 'Media',
    img: '/selfhosted-linux-docs/img/undraw_online-media_opxh.png',
    description: 'Run your own media server with Jellyfin or Plex. Manage libraries, set up reverse proxies, and stream your content from any device on your network or over the internet.',
  },
];

function FeatureCard({title, img, description}) {
  return (
    <div className={styles.featureCard}>
      <div className={styles.featureImgWrap}>
        <img src={img} alt={title} className={styles.featureImg} />
      </div>
      <Heading as="h3" className={styles.featureTitle}>{title}</Heading>
      <p className={styles.featureDesc}>{description}</p>
    </div>
  );
}

export default function Home() {
  const {siteConfig} = useDocusaurusContext();
  return (
    <Layout
      title={siteConfig.title}
      description="Practical Linux administration guides for self-hosted and homelab environments.">

      <header className={styles.hero}>
        <div className={styles.heroInner}>
          <Heading as="h1" className={styles.heroTitle}>
            {siteConfig.title}
          </Heading>
          <p className={styles.heroSubtitle}>{siteConfig.tagline}</p>
          <p className={styles.heroDesc}>
            Practical Linux administration guides for self-hosted and homelab environments.
          </p>
          <div className={styles.heroButtons}>
            <Link className="button button--primary button--lg" to="/docs/intro">
              Get started
            </Link>
            <Link className="button button--secondary button--lg" to="/snippets/intro">
              Snippets
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className={styles.features}>
          <div className="container">
            <div className={styles.featuresGrid}>
              {features.map((f) => (
                <FeatureCard key={f.title} {...f} />
              ))}
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
