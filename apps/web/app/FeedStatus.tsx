"use client";
import { FeedMessage, FeedSkeleton } from "./FeedState";
import s from "./reader.module.css";
import { useReaderContext } from "./Shell";

type Status = {
  isPaused: boolean;
  isError: boolean;
  isFetchNextPageError: boolean;
  isFetching: boolean;
  refetch: () => Promise<unknown>;
};

export function FeedStatus({
  query,
  hasFeed,
}: {
  query: Status;
  hasFeed: boolean;
}) {
  const { t } = useReaderContext();
  if (query.isPaused)
    return hasFeed ? null : (
      <FeedMessage icon="offline" message={t.web.missing} />
    );
  if (query.isError && !query.isFetchNextPageError) {
    const retry = (
      <button
        type="button"
        disabled={query.isFetching}
        onClick={() => query.refetch()}
      >
        {query.isFetching ? t.loading : t.retry}
      </button>
    );
    return hasFeed ? (
      <div className={s.warning} role="alert">
        {t.error} {retry}
      </div>
    ) : (
      <FeedMessage icon="error" message={t.error}>
        {retry}
      </FeedMessage>
    );
  }
  return hasFeed ? null : <FeedSkeleton label={t.loading} />;
}
