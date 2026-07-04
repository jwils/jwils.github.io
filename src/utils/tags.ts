import { getCollection, type CollectionEntry } from 'astro:content';

export const tagSlug = (tag: string) =>
  tag.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

export async function getSortedPosts() {
  return (await getCollection('blog')).sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf(),
  );
}

export async function getTags() {
  const posts = await getSortedPosts();
  const map = new Map<string, { tag: string; slug: string; posts: CollectionEntry<'blog'>[] }>();
  for (const post of posts) {
    for (const tag of post.data.tags) {
      const slug = tagSlug(tag);
      if (!map.has(slug)) map.set(slug, { tag, slug, posts: [] });
      map.get(slug)!.posts.push(post);
    }
  }
  return [...map.values()].sort((a, b) => a.tag.localeCompare(b.tag));
}
