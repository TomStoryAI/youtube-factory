const HEADING = /^##\s+Instagram Reel\s*$/;
const NEXT_HEADING = /^##\s+/;

export function parseInstagramCaption(uploadMarkdown: string): string {
  const lines = uploadMarkdown.split(/\r?\n/);
  const headings: number[] = [];
  lines.forEach((line, index) => {
    if (HEADING.test(line)) headings.push(index);
  });

  if (headings.length === 0) {
    throw new Error('Instagram Reel section missing from upload.md');
  }
  if (headings.length > 1) {
    throw new Error('Multiple Instagram Reel sections found in upload.md');
  }

  const start = headings[0] + 1;
  let end = lines.length;
  for (let i = start; i < lines.length; i += 1) {
    if (NEXT_HEADING.test(lines[i])) {
      end = i;
      break;
    }
  }

  const captionLines = lines
    .slice(start, end)
    .filter((line) => line.trimStart().startsWith('>'))
    .map((line) => line.trimStart().replace(/^> ?/, ''));

  const caption = captionLines.join('\n').trim();
  if (!caption) {
    throw new Error('Instagram Reel caption is empty in upload.md');
  }
  return caption;
}
