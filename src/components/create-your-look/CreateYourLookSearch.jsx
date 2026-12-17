'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  getCategories,
  getYourLookSearchTemplates,
} from '@/store/ready-template/ready-template-operations'
import {
  getCreateYourLookSearchParams,
  getReadyTemplateCategories,
  getYourLookSearchLoading,
  getIsEmptyResultsSearch,
  getYourLookSearchInitialized,
} from '@/store/ready-template/ready-template-selectors'
import {
  setCreateYourLookSearchParams,
  setIsManualSearch,
} from '@/store/ready-template/ready-template-slice'
import { useTranslate, translateTextTo } from '@/utils/translate/translate'
import { useLanguage } from '@/providers/languageContext'
import languagesAndCodes from '@/utils/translate/languagesAndCodes'
import Input from '@/components/shared/input/Input'
import Button from '@/components/shared/button/Button'
import Text from '@/components/shared/text/Text'
import { ChevronLeft, ChevronRight } from 'lucide-react'

const YOUR_LOOK_RAIL_LIMIT = 30
const NEWEST_FILTER = 'Newest'

function getPageSize(width) {
  if (width < 640) return 5
  if (width < 1024) return 7
  return 10
}

function chunkArray(items = [], size = 8) {
  const result = []

  for (let i = 0; i < items.length; i += size) {
    result.push(items.slice(i, i + size))
  }

  return result
}

function TranslatedInlineText({ text, className, caseMode = 'auto' }) {
  const translated = useTranslate(text, { caseMode })

  return <span className={className}>{translated}</span>
}

// Default All rail: random cut of the catalog so reloads / All clicks show different templates.
// Newest button still forces latest explicitly; All may also land on latest by chance.
const ALL_BROWSE_RAIL_MODES = ['latest', 'oldest', 'middle']

function getRandomAllBrowseRailMode(previousMode = '', { avoidPrevious = false } = {}) {
  const previous = String(previousMode || '')
  let pool = ALL_BROWSE_RAIL_MODES

  if (avoidPrevious && previous && ALL_BROWSE_RAIL_MODES.includes(previous)) {
    const alternatives = ALL_BROWSE_RAIL_MODES.filter((mode) => mode !== previous)
    if (alternatives.length) pool = alternatives
  }

  return pool[Math.floor(Math.random() * pool.length)]
}

function getRandomMiddleRailStart() {
  return Number((0.15 + Math.random() * 0.7).toFixed(4))
}

function getAllBrowseRailParams(previous = {}, { avoidPrevious = false } = {}) {
  const railMode = getRandomAllBrowseRailMode(previous?.railMode, { avoidPrevious })
  return {
    railMode,
    railStart: railMode === 'middle' ? getRandomMiddleRailStart() : 0,
  }
}

export default function CreateYourLookSearch() {
  const dispatch = useDispatch()
  const { languageIndex } = useLanguage()

  const categories = useSelector(getReadyTemplateCategories) || []
  const appliedSearchParams = useSelector(getCreateYourLookSearchParams)
  const yourLookSearchLoading = useSelector(getYourLookSearchLoading)
  const isEmptyResultsSearch = useSelector(getIsEmptyResultsSearch)
  const yourLookSearchInitialized = useSelector(getYourLookSearchInitialized)

  const [localQuery, setLocalQuery] = useState(appliedSearchParams?.query || '')
  const [localSelectedCategory, setLocalSelectedCategory] = useState(
    appliedSearchParams?.selectedCategory || 'All',
  )

  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(8)

  const previousSelectedCategoryRef = useRef(localSelectedCategory)

  useEffect(() => {
    dispatch(getCategories({ withCount: true }))
  }, [dispatch])

  useEffect(() => {
    if (yourLookSearchInitialized) return

    const isDefaultRail =
      !appliedSearchParams?.query &&
      (!appliedSearchParams?.selectedCategory ||
        appliedSearchParams.selectedCategory === 'All')

    // Fresh session: true random among latest/oldest/middle (do not treat slice defaults as "previous").
    const browseRail = isDefaultRail
      ? getAllBrowseRailParams()
      : {
          railMode: appliedSearchParams?.railMode || 'latest',
          railStart: appliedSearchParams?.railStart || 0.35,
        }

    const nextParams = {
      ...appliedSearchParams,
      ...browseRail,
      page: appliedSearchParams?.page || 1,
      limit: YOUR_LOOK_RAIL_LIMIT,
    }

    if (isDefaultRail) {
      dispatch(setCreateYourLookSearchParams(browseRail))
    }

    dispatch(
      getYourLookSearchTemplates({
        ...nextParams,
        mode: 'replace',
      }),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, yourLookSearchInitialized])

  useEffect(() => {
    const updatePageSize = () => {
      if (typeof window === 'undefined') return
      setPageSize(getPageSize(window.innerWidth))
    }

    updatePageSize()
    window.addEventListener('resize', updatePageSize)

    return () => window.removeEventListener('resize', updatePageSize)
  }, [])

  const visibleCategories = useMemo(() => {
    return categories
      .filter((item) => Number(item?.templatesCount || 0) > 0)
      .sort((a, b) => {
        const clickDiff =
          Number(b?.clickCount || 0) - Number(a?.clickCount || 0)

        if (clickDiff !== 0) return clickDiff

        return Number(b?.templatesCount || 0) - Number(a?.templatesCount || 0)
      })
  }, [categories])

  const searchStats = useMemo(() => {
    const totalTemplates = visibleCategories.reduce(
      (sum, item) => sum + Number(item?.templatesCount || 0),
      0,
    )

    return {
      totalCategories: visibleCategories.length,
      totalTemplates,
    }
  }, [visibleCategories])

  const translatedStatsText = useTranslate(
    `Explore ${searchStats.totalTemplates} looks across ${searchStats.totalCategories} categories`,
    { caseMode: 'sentence' },
  )

  const emptyResultsText = useTranslate(
    'No templates were found for your search. Try another phrase or category.',
    { caseMode: 'sentence' },
  )

  const pages = useMemo(() => {
    return chunkArray(visibleCategories, pageSize)
  }, [visibleCategories, pageSize])

  const currentPageItems = pages[page] || []
  const hasPrev = page > 0
  const hasNext = page < pages.length - 1

  const isSearchMode =
    Boolean(appliedSearchParams?.query) ||
    (appliedSearchParams?.selectedCategory &&
      appliedSearchParams.selectedCategory !== 'All')

  useEffect(() => {
    if (page > pages.length - 1) {
      setPage(0)
    }
  }, [page, pages.length])

  useEffect(() => {
    const previousSelectedCategory = previousSelectedCategoryRef.current
    previousSelectedCategoryRef.current = localSelectedCategory

    if (
      localSelectedCategory === 'All' ||
      localSelectedCategory === NEWEST_FILTER
    ) {
      setPage(0)
      return
    }

    if (previousSelectedCategory === localSelectedCategory) return

    const activeIndex = visibleCategories.findIndex(
      (item) => item?.value === localSelectedCategory,
    )

    if (activeIndex === -1) return

    const nextPage = Math.floor(activeIndex / pageSize)

    setPage(nextPage)
  }, [localSelectedCategory, visibleCategories, pageSize])

  const runSearch = async ({
    query = localQuery,
    category = localSelectedCategory,
  } = {}) => {
    const normalizedQuery = String(query || '').trim()
    const normalizedCategory = category || 'All'
    const isNewest = normalizedCategory === NEWEST_FILTER
    const isDefaultAllRail =
      !normalizedQuery &&
      (!normalizedCategory || normalizedCategory === 'All')

    let searchQuery = normalizedQuery

    const currentLangCode =
      languagesAndCodes?.languages?.[languageIndex]?.code || 'en'

    if (normalizedQuery && currentLangCode !== 'en') {
      searchQuery = await translateTextTo(
        normalizedQuery,
        'en',
        currentLangCode,
      )
    }

    // All (no query): random latest/oldest/middle (+ random middle cut). Avoid repeating last mode on re-click.
    // Newest: always createdAt desc. Other categories: keep current rail params (ignored by BE when filtered).
    const browseRail = isNewest
      ? { railMode: 'latest', railStart: 0 }
      : isDefaultAllRail
        ? getAllBrowseRailParams(appliedSearchParams, { avoidPrevious: true })
        : {
            railMode: appliedSearchParams?.railMode || 'latest',
            railStart: appliedSearchParams?.railStart || 0.35,
          }

    const nextParams = {
      query: searchQuery,
      selectedCategory: normalizedCategory,
      page: 1,
      limit: YOUR_LOOK_RAIL_LIMIT,
      ...browseRail,
    }

    dispatch(setIsManualSearch(true))
    dispatch(setCreateYourLookSearchParams(nextParams))

    dispatch(
      getYourLookSearchTemplates({
        ...nextParams,
        mode: 'replace',
      }),
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    await runSearch()
  }

  const handleCategorySelect = async (categoryValue) => {
    if (yourLookSearchLoading) return

    const nextCategory = categoryValue || 'All'
    setLocalSelectedCategory(nextCategory)

    if (nextCategory === 'All' || nextCategory === NEWEST_FILTER) {
      setPage(0)
    }

    await runSearch({ category: nextCategory })
  }

  return (
    <section className="gradient-border-card p-5 sm:p-6 lg:p-7">
      <div className="max-w-3xl">
        <Text as="h2" variant="h2" color="white" caseMode="sentence">
          Search your look
        </Text>

        <Text
          as="p"
          variant="body"
          color="muted"
          caseMode="sentence"
          className="mt-3 max-w-2xl"
        >
          Search by style, mood, or phrase and refine results by category.
        </Text>

        <Text
          as="p"
          variant="body-sm"
          color="soft"
          translate={false}
          className="mt-2"
        >
          {translatedStatsText}
        </Text>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-5 rounded-[24px] border border-white/10 bg-white/[0.02] p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input
            id="create-your-look-search"
            type="text"
            placeholder="Search styles, moods, looks..."
            value={localQuery}
            onChange={(e) => setLocalQuery(e.target.value)}
            className="w-full sm:max-w-md"
            inputClassName="h-[40px] w-full rounded-full"
            helpClassName="hidden"
            caseMode="sentence"
          />

          <Button
            type="submit"
            variant="primary"
            loading={yourLookSearchLoading}
            size="sm"
            className="h-[40px] w-full shrink-0 rounded-full px-6 sm:w-auto"
          >
            Search
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant={localSelectedCategory === 'All' ? 'primary' : 'secondary'}
            onClick={() => handleCategorySelect('All')}
            disabled={yourLookSearchLoading}
            size="sm"
            className="rounded-full px-5"
          >
            <span className="inline-flex items-center gap-2">
              <TranslatedInlineText text="All" />
              <span className="rounded-full border border-white/10 bg-black/20 px-2 py-0.5 text-[11px] leading-none text-white/80">
                {searchStats.totalTemplates}
              </span>
            </span>
          </Button>

          <Button
            type="button"
            variant={
              localSelectedCategory === NEWEST_FILTER ? 'primary' : 'secondary'
            }
            onClick={() => handleCategorySelect(NEWEST_FILTER)}
            disabled={yourLookSearchLoading}
            size="sm"
            className="rounded-full px-5"
          >
            <TranslatedInlineText text="Newest" />
          </Button>

          {hasPrev ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setPage((prev) => Math.max(prev - 1, 0))}
              size="sm"
              className="rounded-full px-5"
              aria-label="Previous categories"
            >
              <ChevronLeft size={16} />
            </Button>
          ) : null}

          {currentPageItems.map((item) => {
            const isActive = localSelectedCategory === item.value

            return (
              <Button
                key={item.value}
                type="button"
                variant={isActive ? 'primary' : 'secondary'}
                onClick={() => handleCategorySelect(item.value)}
                disabled={yourLookSearchLoading}
                size="sm"
                className="rounded-full px-5"
              >
                <span className="inline-flex items-center gap-2">
                  <TranslatedInlineText
                    text={item.value}
                    className="max-w-[180px] truncate"
                  />
                  <span className="rounded-full border border-white/10 bg-black/20 px-2 py-0.5 text-[11px] leading-none text-white/80">
                    {item.templatesCount}
                  </span>
                </span>
              </Button>
            )
          })}

          {hasNext ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                setPage((prev) => Math.min(prev + 1, pages.length - 1))
              }
              size="sm"
              className="rounded-full px-5"
              aria-label="Next categories"
            >
              <ChevronRight size={16} />
            </Button>
          ) : null}
        </div>
      </form>

      {!yourLookSearchLoading && isSearchMode && isEmptyResultsSearch ? (
        <div className="mt-4 rounded-[20px] border border-white/10 bg-white/[0.02] px-4 py-3">
          <Text as="p" variant="body-sm" color="muted" caseMode="sentence">
            {emptyResultsText}
          </Text>
        </div>
      ) : null}
    </section>
  )
}
