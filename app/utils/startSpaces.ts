export interface Shortcut {
  title: string
  url: string
  icon?: string | null
  color?: string
  id?: number
  category?: string | null
}

const sites = {
  github: ['GitHub', 'github.com', 'github', '#191e24'],
  youtube: ['YouTube', 'www.youtube.com', 'youtube', '#f52032'],
  bilibili: ['哔哩哔哩', 'www.bilibili.com', 'bilibili', '#f4759c'],
  zhihu: ['知乎', 'www.zhihu.com', 'zhihu', '#1677ff'],
  notion: ['Notion', 'www.notion.com', 'notion', '#191d20'],
  figma: ['Figma', 'www.figma.com', 'figma', '#8250df'],
  chatgpt: ['ChatGPT', 'chatgpt.com', 'openai', '#10977e'],
  drive: ['云端硬盘', 'drive.google.com', 'googledrive', '#20a163'],
  gmail: ['Gmail', 'mail.google.com', 'gmail', '#dd483e'],
  trello: ['Trello', 'trello.com', 'trello', '#2569dd'],
  slack: ['Slack', 'slack.com', 'slack', '#612466'],
  zoom: ['Zoom', 'zoom.us', 'zoom', '#247bf6'],
  wiki: ['维基百科', 'zh.wikipedia.org', 'wikipedia', '#212426'],
  coursera: ['Coursera', 'www.coursera.org', 'coursera', '#145cc0'],
  medium: ['Medium', 'medium.com', 'medium', '#141719'],
  mdn: ['MDN', 'developer.mozilla.org', 'mdnwebdocs', '#1e2631'],
  leetcode: ['力扣', 'leetcode.cn', 'leetcode', '#d7880a'],
  douban: ['豆瓣', 'www.douban.com', 'douban', '#008947'],
  twitch: ['Twitch', 'www.twitch.tv', 'twitch', '#9146ff'],
  spotify: ['Spotify', 'open.spotify.com', 'spotify', '#16b860'],
  netflix: ['Netflix', 'www.netflix.com', 'netflix', '#e50914'],
  rednote: ['小红书', 'www.xiaohongshu.com', 'xiaohongshu', '#ff2442'],
  vue: ['Vue', 'vuejs.org', 'vuedotjs', '#36ac82'],
  npm: ['npm', 'www.npmjs.com', 'npm', '#c93333'],
  vercel: ['Vercel', 'vercel.com', 'vercel', '#17181a'],
  stack: ['Stack Overflow', 'stackoverflow.com', 'stackoverflow', '#e57924'],
  juejin: ['掘金', 'juejin.cn', 'juejin', '#2472ff'],
} as const

const brands = new Map(Object.values(sites).map(([, host, brand, color]) => [
  host.replace(/^www\./, ''), { icon: `i-simple-icons-${brand}`, color },
]))

export function shortcutBrand(url: string) {
  if (!URL.canParse(url)) return
  return brands.get(new URL(url).hostname.replace(/^www\./, ''))
}

function group(name: string, icon: string, ...keys: (keyof typeof sites)[]) {
  const items: Shortcut[] = keys.map(key => {
    const [title, host, brand, color] = sites[key]
    return { title, url: `https://${host}`, icon: `i-simple-icons-${brand}`, color }
  })
  return { name, icon: `i-lucide-${icon}`, items }
}

export const startSpaces = [
  group('常用', 'layout-grid', 'github', 'youtube', 'bilibili', 'zhihu', 'notion', 'figma', 'chatgpt'),
  group('工作', 'briefcase-business', 'gmail', 'drive', 'notion', 'trello', 'slack', 'zoom', 'figma'),
  group('学习', 'book-open', 'wiki', 'coursera', 'medium', 'zhihu', 'leetcode', 'mdn', 'chatgpt'),
  group('娱乐', 'gamepad-2', 'bilibili', 'youtube', 'spotify', 'douban', 'netflix', 'twitch', 'rednote'),
  group('开发', 'code-xml', 'github', 'juejin', 'vue', 'npm', 'vercel', 'mdn', 'stack'),
]
