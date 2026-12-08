// components/document-detail/KeyPointsSection.tsx
import {
  Box,
  Flex,
  VStack,
  HStack,
  Text,
  Button,
  Icon,
  Spinner,
  IconButton,
  useColorModeValue,
  useToast,
  Divider,
  List,
  ListItem,
  Tooltip,
  Badge,
  Collapse,
} from "@chakra-ui/react";

import {
  CopyIcon,
  RepeatIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from "@chakra-ui/icons";
import { FiList, FiZap, FiCheckSquare } from "react-icons/fi";
import { useState, useEffect } from "react";
import { documentsService } from "../services/documents.services";
import { useTranslation } from "react-i18next";

/* ─── Types ───────────────────────────────────────────────────────────── */

interface InsightItem {
  category: string;
  content: string;
  priority: number;
}

/* ─── Category config ─────────────────────────────────────────────────── */
const CATEGORY_CONFIG: Record<
  string,
  { color: string; label: string; emoji: string }
> = {
  ACTION:    { color: "red",    label: "Action",    emoji: "⚡" },
  DEADLINE:  { color: "orange", label: "Deadline",  emoji: "📅" },
  FINANCIAL: { color: "green",  label: "Financial", emoji: "💰" },
  RISK:      { color: "yellow", label: "Risk",      emoji: "⚠️" },
  PARTY:     { color: "blue",   label: "Party",     emoji: "👤" },
  GENERAL:   { color: "gray",   label: "Info",      emoji: "ℹ️" },
};

const DEFAULT_VISIBLE = 3;
const CATEGORY_TAG_RE = /^\[([A-Z]+)\]\s*(.+)/;

/* ─── Parser ───────────────────────────────────────────────────────────── */

function parseInsightItems(value: unknown): InsightItem[] {
  if (!value) return [];

  if (typeof value === "object" && value !== null) {
    const obj = value as Record<string, unknown>;

    if (Array.isArray(obj.items)) {
      return obj.items
        .filter(
          (i): i is InsightItem =>
            typeof i === "object" &&
            i !== null &&
            "category" in i &&
            "content" in i
        )
        .map((i, idx) => ({
          category: String(i.category).toUpperCase(),
          content:  String(i.content),
          priority: i.priority ?? idx + 1,
        }));
    }

    if (typeof obj.insights === "string") return parseInsightItems(obj.insights);
  }

  if (typeof value === "string") {
    return value
      .split(/\n+|(?<=\S)\s*[•·]\s*(?=\[)/)
      .map((line) => line.replace(/^[\s\-•*·]+/, "").trim())
      .filter(Boolean)
      .map((content, idx) => {
        const match = CATEGORY_TAG_RE.exec(content);
        return {
          category: match ? match[1] : "GENERAL",
          content:  match ? match[2] : content,
          priority: idx + 1,
        };
      });
  }

  if (Array.isArray(value)) {
    return value.map((item, idx) => {
      if (typeof item === "string") {
        const match = CATEGORY_TAG_RE.exec(item);
        return {
          category: match ? match[1] : "GENERAL",
          content:  match ? match[2] : item,
          priority: idx + 1,
        };
      }

      const obj =
        typeof item === "object" && item !== null
          ? (item as Record<string, unknown>)
          : undefined;

      return {
        category: String(obj?.category ?? "GENERAL").toUpperCase(),
        content:  String(obj?.content ?? item),
        priority:
          typeof obj?.priority === "number" ? obj.priority : idx + 1,
      };
    });
  }

  return [];
}

/* ─── Props ───────────────────────────────────────────────────────────── */

interface KeyPointsSectionProps {
  documentId: string;
  existingKeyPoints?: unknown;
  onKeyPointsUpdate: (keyPoints: string[]) => void;
}

type SectionState = "idle" | "loading" | "done" | "error";

/* ─── Component ───────────────────────────────────────────────────────── */

export function KeyPointsSection({
  documentId,
  existingKeyPoints,
  onKeyPointsUpdate,
}: Readonly<KeyPointsSectionProps>) {
  const toast = useToast();
  const { t } = useTranslation();

  const initial = parseInsightItems(existingKeyPoints);

  const [items,    setItems]    = useState<InsightItem[]>(initial);
  const [state,    setState]    = useState<SectionState>(
    initial.length > 0 ? "done" : "idle"
  );
  const [errorMsg, setErrorMsg] = useState("");
  const [showAll,  setShowAll]  = useState(false);

  useEffect(() => {
    const parsed = parseInsightItems(existingKeyPoints);
    if (parsed.length > 0) {
      setItems(parsed);
      setState("done");
    }
  }, [existingKeyPoints]);

  const sectionBorder = useColorModeValue("gray.200", "gray.600");
  const labelColor    = useColorModeValue("gray.600", "gray.300");
  const iconBg        = useColorModeValue("purple.50", "rgba(139,92,246,0.12)");
  const itemBg        = useColorModeValue("gray.50",  "gray.750");
  const itemHoverBg   = useColorModeValue("blue.50",  "rgba(59,130,246,0.08)");
  const textColor     = useColorModeValue("gray.800", "gray.100");
  const headingColor  = useColorModeValue("gray.900", "white");
  const showMoreBg    = useColorModeValue("gray.50",  "gray.750");

  const visibleItems = showAll ? items : items.slice(0, DEFAULT_VISIBLE);
  const hasMore      = items.length > DEFAULT_VISIBLE;
  const hiddenCount  = items.length - DEFAULT_VISIBLE;

  /* ─── Extract ─────────────────────────────────────────────────────── */

  const handleExtract = async () => {
    setState("loading");
    setErrorMsg("");
    setShowAll(false);

    try {
      const result = await documentsService.extractInsights(documentId);
      const parsed = parseInsightItems(result);

      setItems(parsed);
      onKeyPointsUpdate(parsed.map((i) => `[${i.category}] ${i.content}`));
      setState("done");

      toast({
        title: parsed.length > 0
          ? t("keyPoints.toastExtracted", { count: parsed.length })
          : t("keyPoints.toastEmpty"),
        status:   parsed.length > 0 ? "success" : "warning",
        duration: 2500,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Extraction failed";
      setState("error");
      setErrorMsg(msg);

      toast({
        title:    t("keyPoints.toastFailed"),
        status:   "error",
        duration: 3000,
      });
    }
  };

  /* ─── Copy ───────────────────────────────────────────────────────── */

  const handleCopyAll = () => {
    const text = items
      .map((item, i) => `${i + 1}. [${item.category}] ${item.content}`)
      .join("\n");
    void navigator.clipboard.writeText(text);
    toast({
      title:    t("keyPoints.toastCopied"),
      status:   "success",
      duration: 1500,
    });
  };

  /* ─── Render ─────────────────────────────────────────────────────── */

  return (
    <VStack spacing={0} align="stretch">

      {/* ── Header ── */}
      <Flex
        justify="space-between"
        align={{ base: "flex-start", sm: "center" }}
        direction={{ base: "column", sm: "row" }}
        gap={{ base: 3, sm: 0 }}
        mb={4}
      >
        <HStack spacing={3}>
          <Flex
            w="36px"
            h="36px"
            borderRadius="10px"
            bg={iconBg}
            align="center"
            justify="center"
            flexShrink={0}
          >
            <Icon as={FiList} color="purple.500" boxSize={4} />
          </Flex>

          <VStack spacing={0} align="flex-start">
            <Text fontWeight="700" fontSize={{ base: "sm", md: "md" }} color={headingColor}>
              {t("keyPoints.title")}
            </Text>
            <Text fontSize="xs" color={labelColor}>
              {state === "done"
                ? t("keyPoints.subtitleDone", { count: items.length })
                : t("keyPoints.subtitleIdle")}
            </Text>
          </VStack>
        </HStack>

        <HStack spacing={2} flexShrink={0}>
          {state === "done" && (
            <>
              <Tooltip label={t("keyPoints.btnCopy")}>
                <IconButton
                  icon={<CopyIcon />}
                  aria-label={t("keyPoints.btnCopy")}
                  size="sm"
                  variant="ghost"
                  onClick={handleCopyAll}
                />
              </Tooltip>
              <Button
                leftIcon={<RepeatIcon />}
                size="sm"
                variant="outline"
                colorScheme="purple"
                onClick={() => void handleExtract()}
              >
                {/* Shorten label on mobile */}
                <Box display={{ base: "none", md: "inline" }}>
                  {t("keyPoints.btnReextract")}
                </Box>
                <Box display={{ base: "inline", md: "none" }}>
                  {t("keyPoints.btnReextract").split(" ")[0]}
                </Box>
              </Button>
            </>
          )}

          {state === "idle" && (
            <Button
              leftIcon={<Icon as={FiZap} />}
              size="sm"
              colorScheme="purple"
              onClick={() => void handleExtract()}
            >
              {t("keyPoints.btnExtract")}
            </Button>
          )}

          {state === "error" && (
            <Button
              size="sm"
              colorScheme="red"
              variant="outline"
              leftIcon={<RepeatIcon />}
              onClick={() => void handleExtract()}
            >
              {t("keyPoints.btnRetry")}
            </Button>
          )}
        </HStack>
      </Flex>

      <Divider mb={4} borderColor={sectionBorder} />

      {/* ── States ── */}

      {state === "idle" && (
        <EmptyState
          icon={FiCheckSquare}
          title={t("keyPoints.emptyTitle")}
          description={t("keyPoints.emptyDescription")}
        />
      )}

      {state === "loading" && <KeyPointsLoadingSkeleton />}

      {state === "error" && (
        <Box
          bg="red.50"
          border="1px solid"
          borderColor="red.200"
          borderRadius="lg"
          p={{ base: 3, md: 4 }}
        >
          <Text color="red.600" fontSize="sm">{errorMsg}</Text>
        </Box>
      )}

      {state === "done" && items.length > 0 && (
        <VStack spacing={3} align="stretch">

          {/* ── Always-visible items ── */}
          <List spacing={2}>
            {visibleItems.map((item, index) => (
              <InsightItemRow
                key={`${item.category}-${item.priority}-${item.content}`}
                item={item}
                index={index}
                itemBg={itemBg}
                itemHoverBg={itemHoverBg}
                sectionBorder={sectionBorder}
                textColor={textColor}
              />
            ))}
          </List>

          {/* ── Show More / Show Less ── */}
          {hasMore && (
            <Box>
              <Collapse in={showAll} animateOpacity>
                <List spacing={2} mb={2}>
                  {items.slice(DEFAULT_VISIBLE).map((item, index) => (
                    <InsightItemRow
                      key={`${item.category}-${item.priority}-${item.content}`}
                      item={item}
                      index={DEFAULT_VISIBLE + index}
                      itemBg={itemBg}
                      itemHoverBg={itemHoverBg}
                      sectionBorder={sectionBorder}
                      textColor={textColor}
                    />
                  ))}
                </List>
              </Collapse>

              <Button
                size="sm"
                variant="ghost"
                width="100%"
                bg={showMoreBg}
                borderRadius="lg"
                rightIcon={showAll ? <ChevronUpIcon /> : <ChevronDownIcon />}
                onClick={() => setShowAll(!showAll)}
                color={labelColor}
                _hover={{ bg: itemHoverBg }}
              >
                {showAll
                  ? t("keyPoints.showLess")
                  : t("keyPoints.showMore", { count: hiddenCount })}
              </Button>
            </Box>
          )}
        </VStack>
      )}

      {state === "done" && items.length === 0 && (
        <Box
          bg={itemBg}
          border="1px solid"
          borderColor={sectionBorder}
          borderRadius="xl"
          p={5}
          textAlign="center"
        >
          <Text fontSize="sm" color={labelColor}>
            {t("keyPoints.toastEmpty")}
          </Text>
        </Box>
      )}
    </VStack>
  );
}

/* ─── Insight Item Row ───────────────────────────────────────────────── */

function InsightItemRow({
  item,
  index,
  itemBg,
  itemHoverBg,
  sectionBorder,
  textColor,
}: Readonly<{
  item: InsightItem;
  index: number;
  itemBg: string;
  itemHoverBg: string;
  sectionBorder: string;
  textColor: string;
}>) {
  const config = CATEGORY_CONFIG[item.category] ?? CATEGORY_CONFIG.GENERAL;

  return (
    <ListItem>
      <Flex
        gap={3}
        p={{ base: 2.5, md: 3 }}
        bg={itemBg}
        borderRadius="lg"
        border="1px solid"
        borderColor={sectionBorder}
        _hover={{ bg: itemHoverBg }}
        align="flex-start"
        wrap="wrap"
      >
        {/* Priority number */}
        <Flex
          w="22px"
          h="22px"
          borderRadius="full"
          flexShrink={0}
          bg="purple.100"
          color="purple.700"
          align="center"
          justify="center"
          mt="1px"
        >
          <Text fontSize="11px" fontWeight="700">{index + 1}</Text>
        </Flex>

        {/* Content — grows to fill available space */}
        <Text
          fontSize={{ base: "xs", md: "sm" }}
          color={textColor}
          flex={1}
          minW="0"           /* prevents overflow blowing out the row */
          wordBreak="break-word"
        >
          {item.content}
        </Text>

        {/* Category badge — always on its own line on xs screens */}
        <Badge
          colorScheme={config.color}
          fontSize="10px"
          borderRadius="md"
          flexShrink={0}
          alignSelf={{ base: "flex-end", sm: "flex-start" }}
          mt={{ base: 1, sm: 0 }}
        >
          {config.emoji} {config.label}
        </Badge>
      </Flex>
    </ListItem>
  );
}

/* ─── Skeleton ───────────────────────────────────────────────────────── */

function KeyPointsLoadingSkeleton() {
  const { t }  = useTranslation();
  const bg = useColorModeValue("gray.100", "gray.700");
  const border = useColorModeValue("gray.200", "gray.600");

  return (
    <VStack spacing={2} align="stretch">
      <HStack spacing={3} mb={2}>
        <Spinner size="sm" color="purple.500" />
        <Text fontSize="sm" color="purple.500">
          {t("keyPoints.loading")}
        </Text>
      </HStack>
      {[1, 2, 3].map((i) => (
        <Box
          key={i}
          h={{ base: "38px", md: "44px" }}
          borderRadius="lg"
          bg={bg}
          border="1px solid"
          borderColor={border}
        />
      ))}
    </VStack>
  );
}

/* ─── Empty State ───────────────────────────────────────────────────── */

function EmptyState({
  icon,
  title,
  description,
}: Readonly<{
  icon: React.ComponentType;
  title: string;
  description: string;
}>) {
  const color = useColorModeValue("gray.400", "gray.500");

  return (
    <Flex
      direction="column"
      align="center"
      justify="center"
      py={{ base: 6, md: 10 }}
      gap={2}
      px={4}
    >
      <Icon as={icon} boxSize={{ base: 6, md: 8 }} color={color} />
      <Text fontWeight="600" color={color} fontSize="sm" textAlign="center">
        {title}
      </Text>
      <Text
        fontSize="xs"
        color={color}
        textAlign="center"
        maxW={{ base: "240px", md: "320px" }}
      >
        {description}
      </Text>
    </Flex>
  );
}