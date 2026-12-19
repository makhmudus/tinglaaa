export default function Cover({ book }) {
  const style = book.coverImg ? { backgroundImage: `url(${book.coverImg})` } : undefined
  return (
    <span className={`cover cover-${book.scene} ${book.coverImg ? 'has-img' : ''}`} style={style}>
      {book.coverImg ? '' : book.cover}
    </span>
  )
}
