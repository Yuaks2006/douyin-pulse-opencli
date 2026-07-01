import { cli, Strategy } from '@jackwener/opencli/registry';

cli({
  site: 'douyin',
  name: 'search',
  description: '搜索抖音公开视频作品（本地实验 adapter，依赖浏览器登录态/站点接口状态）',
  access: 'read',
  example: 'opencli douyin search "大学生 实习 简历" --limit 20 -f yaml',
  domain: 'www.douyin.com',
  strategy: Strategy.COOKIE,
  browser: true,
  args: [
    { name: 'query', required: true, positional: true, help: '搜索关键词' },
    { name: 'limit', type: 'int', default: 20, help: '结果数量（建议先小批量）' },
    { name: 'sort', default: 'general', choices: ['general', 'likes', 'latest'], help: '排序：general 综合 / likes 最多点赞 / latest 最新发布' },
    { name: 'publish_time', default: 'all', choices: ['all', 'day', 'week', 'halfyear'], help: '发布时间过滤' },
  ],
  columns: ['rank', 'aweme_id', 'title', 'author', 'digg_count', 'comment_count', 'share_count', 'url'],
  func: async (page, kwargs) => {
    const limit = Math.max(1, Math.min(Number(kwargs.limit || 20), 50));
    const sortMap = { general: 0, likes: 1, latest: 2 };
    const publishMap = { all: 0, day: 1, week: 7, halfyear: 182 };
    const sortType = sortMap[kwargs.sort] ?? 0;
    const publishTime = publishMap[kwargs.publish_time] ?? 0;
    const keyword = String(kwargs.query || '').trim();
    if (!keyword) {
      throw new Error('query is required');
    }

    await page.goto(`https://www.douyin.com/search/${encodeURIComponent(keyword)}?type=video`);
    await page.wait(2);

    const payload = await page.evaluate(`
      (async () => {
        const params = new URLSearchParams({
          keyword: ${JSON.stringify(keyword)},
          search_channel: 'aweme_video_web',
          sort_type: String(${sortType}),
          publish_time: String(${publishTime}),
          search_source: 'normal_search',
          query_correct_type: '1',
          is_filter_search: String(${sortType || publishTime ? 1 : 0}),
          offset: '0',
          count: String(${limit}),
          aid: '6383',
        });
        const endpoint = new URL('/aweme/v1/web/general/search/single/', 'https://www.douyin.com');
        endpoint.search = params.toString();
        const response = await fetch(endpoint.toString(), {
          method: 'GET',
          credentials: 'include',
          headers: {
            accept: 'application/json, text/plain, */*',
            referer: location.href,
          },
        });
        const text = await response.text();
        let json = {};
        try {
          json = JSON.parse(text);
        } catch (error) {
          return { ok: false, status: response.status, error: 'non_json_response', preview: text.slice(0, 300) };
        }
        return { ok: response.ok, status: response.status, json };
      })()
    `);

    if (!payload?.ok) {
      throw new Error(`Douyin search request failed: status=${payload?.status ?? 'unknown'} ${payload?.error ?? ''} ${payload?.preview ?? ''}`);
    }

    const rawItems = Array.isArray(payload.json?.data)
      ? payload.json.data.map(entry => entry?.aweme_info).filter(Boolean)
      : [];

    return rawItems.slice(0, limit).map((item, index) => {
      const awemeId = item.aweme_id ?? '';
      const author = item.author ?? {};
      const stats = item.statistics ?? {};
      return {
        rank: index + 1,
        aweme_id: awemeId,
        title: item.desc ?? '',
        author: author.nickname ?? '',
        sec_uid: author.sec_uid ?? '',
        digg_count: stats.digg_count ?? 0,
        comment_count: stats.comment_count ?? 0,
        share_count: stats.share_count ?? 0,
        collect_count: stats.collect_count ?? 0,
        create_time: item.create_time ?? '',
        url: awemeId ? `https://www.douyin.com/video/${awemeId}` : '',
      };
    });
  },
});
