import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRssOrAtomXml } from './connectors';

test('parseRssOrAtomXml parses RSS 2.0 items and strips HTML safely', () => {
  const sampleRss = `<?xml version="1.0" encoding="UTF-8" ?>
  <rss version="2.0">
    <channel>
      <item>
        <title><![CDATA[AWS Announces Graviton Instances for Inference]]></title>
        <link>https://aws.amazon.com/blogs/aws/graviton-inference</link>
        <pubDate>Wed, 09 Dec 2026 12:00:00 GMT</pubDate>
        <description><![CDATA[<p>Lower cost compute for <strong>ARM64</strong> workloads.</p>]]></description>
        <guid>aws-123</guid>
      </item>
      <item>
        <title>Unsafe Link Should Be Rejected</title>
        <link>javascript:alert(1)</link>
        <description>Bad protocol</description>
      </item>
    </channel>
  </rss>`;

  const records = parseRssOrAtomXml(sampleRss, 'aws-news', 'AWS News Blog');
  assert.equal(records.length, 1);
  assert.equal(records[0].title, 'AWS Announces Graviton Instances for Inference');
  assert.equal(records[0].url, 'https://aws.amazon.com/blogs/aws/graviton-inference');
  assert.equal(records[0].description, 'Lower cost compute for ARM64 workloads.');
});

test('parseRssOrAtomXml parses Atom entries cleanly', () => {
  const sampleAtom = `<?xml version="1.0" encoding="UTF-8"?>
  <feed xmlns="http://www.w3.org/2005/Atom">
    <entry>
      <id>http://arxiv.org/abs/2612.01234</id>
      <published>2026-12-09T08:00:00Z</published>
      <title>Efficient Agentic Tool Routing via Small Verifiers</title>
      <summary>A compact classifier routes tool calls.</summary>
      <link href="https://arxiv.org/abs/2612.01234" rel="alternate" />
    </entry>
  </feed>`;

  const records = parseRssOrAtomXml(sampleAtom, 'arxiv', 'arXiv Research');
  assert.equal(records.length, 1);
  assert.equal(records[0].url, 'https://arxiv.org/abs/2612.01234');
  assert.equal(records[0].category, 'AI Agents');
});

test('parseRssOrAtomXml truncates long descriptions on word boundaries with ellipsis', () => {
  const longText = `${'engineering '.repeat(35)}architecture`;
  const rss = `<rss><channel><item><title>Long Description Test</title><link>https://example.com/post</link><description>${longText}</description></item></channel></rss>`;
  const records = parseRssOrAtomXml(rss, 'google-developers', 'Google Developers Blog');
  assert.equal(records.length, 1);
  assert.ok(records[0].description.endsWith('engineering...'));
});

