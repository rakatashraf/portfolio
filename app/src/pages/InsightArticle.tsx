import { Link, useParams } from 'react-router-dom'
import { publishedInsights } from '../editorial'
import NotFound from './NotFound'
export default function InsightArticle() {
  const { slug } = useParams()
  const article = publishedInsights.find((item) => item.slug === slug)
  if (!article) return <NotFound />
  return <article className="section page-head case-study"><div className="wrap"><Link to="/insights">← All insights</Link><p className="eyebrow">{article.date}</p><h1>{article.title}</h1><p className="lede">{article.summary}</p>{article.paragraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)}{article.source && <a href={article.source} target="_blank" rel="noreferrer">Original source ↗</a>}</div></article>
}
