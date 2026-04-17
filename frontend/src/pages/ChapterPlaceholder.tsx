interface Props {
  num: string;
  title: string;
}

export function ChapterPlaceholder({ num, title }: Props) {
  return (
    <article className="page">
      <h2>
        Chapter {num}: {title}
      </h2>
      <p>
        This chapter is not written yet. The widgets and narrative land in
        tasks 7–10 of ticket OAP-0001.
      </p>
    </article>
  );
}
