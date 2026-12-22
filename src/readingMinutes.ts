/** Reading time at 220 words a minute, from a post's Markdown. Images and list markers don't count as words. */
export function readingMinutes(markdown = '') {
	const words = markdown.replace(/!\[[^\]]*\]\([^)]*\)/g, '').split(/\s+/).filter(word => /\p{L}/u.test(word));
	return Math.max(1, Math.ceil(words.length / 220));
}
