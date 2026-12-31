<script setup lang="ts">
type ProductInfo = {
  name: string;
  sku?: string;
  shortDescription?: string;
  description?: string;
  image?: { sourceUrl?: string };
};

const props = defineProps({
  info: { type: Object as PropType<ProductInfo>, required: true },
});

const stripHtml = (html?: string) =>
  (html ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const { site } = useAppConfig() as any;
const siteName: string = site?.name || 'NuxtCommerce';

const siteOrigin = useSiteOrigin();

// canonical 必须用固定站点域：CF Pages 上 useRequestURL() 的 origin 是 http://localhost
const canonical = useCanonicalUrl();

const baseImage: string = props.info.image?.sourceUrl || '/images/placeholder.jpg';
const absolutize = (u?: string) => (!u ? '' : u.startsWith('http') ? u : `${siteOrigin}${u}`);
const ogImage = absolutize(baseImage);
const twitterImage = absolutize(baseImage);

const rawDescription = props.info.shortDescription && stripHtml(props.info.shortDescription) ? stripHtml(props.info.shortDescription) : stripHtml(props.info.description);
const fallbackDescription: string = (site as any)?.description || '';
const description = rawDescription?.slice(0, 160) || fallbackDescription;

const productSchema = computed(() => {
  const images = [ogImage].filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: props.info.name,
    description,
    image: images,
    sku: props.info.sku || undefined,
    brand: { '@type': 'Brand', name: siteName },
  };
});

useSeoMeta({
  title: props.info.name,
  description,
  ogTitle: props.info.name,
  ogDescription: description,
  ogType: 'article',
  ogImage,
  ogUrl: canonical,
  ogSiteName: siteName,
  twitterTitle: props.info.name,
  twitterDescription: description,
  twitterCard: 'summary_large_image',
  twitterImage,
});

useHead({
  htmlAttrs: { lang: 'zh-CN' },
  link: [{ rel: 'canonical', href: canonical }],
  script: [{ type: 'application/ld+json', innerHTML: JSON.stringify(productSchema.value) }],
});
</script>

<template>
  <slot />
</template>
