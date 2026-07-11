import {
  Box, Text, VStack, Divider, Flex, Badge, Spinner,
  useColorModeValue,
} from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import type { VersionDetail, DiffLine } from "../../types/versionHistory";

// ── Diff line renderer ────────────────────────────────────────────────────────
function DiffLineItem({ line }: { line: DiffLine }) {
  const addBg       = useColorModeValue("#f0fff4", "rgba(46,160,67,0.08)");
  const addWordBg   = useColorModeValue("#dcffe4", "rgba(46,160,67,0.2)");
  const addColor    = useColorModeValue("#24292f", "#c9d1d9");

  const delBg       = useColorModeValue("#fff5f5", "rgba(248,81,73,0.08)");
  const delWordBg   = useColorModeValue("#ffe0e0", "rgba(248,81,73,0.2)");
  const delColor    = useColorModeValue("#24292f", "#c9d1d9");

  const textColor   = useColorModeValue("#24292f", "#c9d1d9");

  if (line.type === "addition") {
    return (
      <Box w="100%" bg={addBg} px="4px" borderRadius="sm">
        <Text fontSize="14px" lineHeight={1.85}>
          <Box as="span" bg={addWordBg} color={addColor} borderRadius="sm" px="2px">
            {line.content}
          </Box>
        </Text>
      </Box>
    );
  }
  if (line.type === "deletion") {
    return (
      <Box w="100%" bg={delBg} px="4px" borderRadius="sm">
        <Text fontSize="14px" lineHeight={1.85}>
          <Box as="span" bg={delWordBg} color={delColor} borderRadius="sm" px="2px">
            {line.content}
          </Box>
        </Text>
      </Box>
    );
  }
  if (line.type === "modification") {
    return (
      <Flex w="100%" fontSize="14px" lineHeight={1.85} align="stretch" flexWrap="wrap">
        {line.oldContent && (
          <Box bg={delBg} borderRadius="sm" px="4px" display="flex" alignItems="center">
            <Box as="span" bg={delWordBg} color={delColor} borderRadius="sm" px="2px">
              {line.oldContent}
            </Box>
          </Box>
        )}
        <Box flex={1} bg={addBg} borderRadius="sm" px="4px" display="flex" alignItems="center">
          <Box as="span" bg={addWordBg} color={addColor} borderRadius="sm" px="2px">
            {line.content}
          </Box>
        </Box>
      </Flex>
    );
  }
  return (
    <Text w="100%" fontSize="14px" lineHeight={1.85} color={textColor}>
      {line.content}
    </Text>
  );
}

// ── Version banner ────────────────────────────────────────────────────────────

function VersionBanner({ version }: { version: VersionDetail }) {
  const { t } = useTranslation();
  const bg     = useColorModeValue("blue.50",  "blue.900");
  const color  = useColorModeValue("blue.700", "blue.200");
  const border = useColorModeValue("blue.200", "blue.700");

  if (version.isCurrent) return null;

  const isRestored = (version.label ?? "").startsWith("Restored from");

  return (
    <Box bg={bg} border="0.5px solid" borderColor={border}
      borderRadius="md" px={4} py={2} mb={5}>
      <Text fontSize="12px" color={color} fontWeight="500">
        {isRestored
          ? t("versionHistory.bannerRestored", "{{label}} — this version is now current.", { label: version.label })
          : t("versionHistory.bannerSnapshot",
              "Viewing version {{number}}{{label}}. Read-only snapshot.",
              {
                number: version.versionNumber,
                label: version.label ? ` — ${version.label}` : "",
              }
            )
        }
      </Text>
    </Box>
  );
}

// ── Plain text renderer ───────────────────────────────────────────────────────

function PlainTextContent({ text }: { text: string }) {
  const textColor = useColorModeValue("gray.700", "gray.300");
  const lines = text.split("\n").filter((l) => l.trim());
  return (
    <VStack align="stretch" spacing={3}>
      {lines.map((line, i) => (
        <Text key={i} fontSize={{ base: "13px", md: "14px" }} lineHeight={1.85} color={textColor}>
          {line}
        </Text>
      ))}
    </VStack>
  );
}

// ── Loading skeleton ──────────────────────────────────────────────────────────

function ContentLoading() {
  const { t } = useTranslation();
  const color = useColorModeValue("gray.400", "gray.500");
  return (
    <Flex align="center" justify="center" py={12} gap={3}>
      <Spinner size="sm" color="blue.400" />
      <Text fontSize="13px" color={color}>
        {t("versionHistory.loadingContent", "Loading content...")}
      </Text>
    </Flex>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyState() {
  const { t } = useTranslation();
  const color = useColorModeValue("gray.400", "gray.500");
  return (
    <Flex align="center" justify="center" minH="400px">
      <Text fontSize="sm" color={color}>
        {t("versionHistory.selectPrompt", "Select a version to preview its content")}
      </Text>
    </Flex>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface DocumentDiffPreviewProps {
  version:        VersionDetail | null;
  showDiff:       boolean;
  plainContent:   string | null;
  contentLoading: boolean;
}

export default function DocumentDiffPreview({
  version,
  showDiff,
  plainContent,
  contentLoading,
}: DocumentDiffPreviewProps) {
  const { t } = useTranslation();

  const pageBg      = useColorModeValue("white",    "gray.800");
  const border      = useColorModeValue("gray.200", "gray.700");
  const textPrimary = useColorModeValue("gray.800", "gray.100");
  const textMuted   = useColorModeValue("gray.500", "gray.400");
  const cleanTextColor = useColorModeValue("gray.700", "gray.300");

  if (!version) return <EmptyState />;

  const hasPlainContent = !!plainContent;
  const hasDiff         = version.diff.length > 0;
  const isRestored      = (version.label ?? "").startsWith("Restored from");

  // The "Show changes" toggle now genuinely controls whether we render
  // colored diff highlights, for ANY version — current, restored, or
  // historical — as long as diff data exists. It's no longer overridden
  // by isCurrent/isRestored.
  const renderDiffHighlights = showDiff && hasDiff;

  return (
    <Box
      bg={pageBg}
      minH="100%"
      px={{ base: 4, sm: 6, md: 10 }}
      py={{ base: 5, md: 8 }}
    >
      {/* Document header */}
      <Flex align="baseline" gap={3} mb={1} flexWrap="wrap">
        <Text fontSize={{ base: "xl", md: "2xl" }} fontWeight="600" color={textPrimary}>
          v{version.versionNumber}
        </Text>
        {version.label && (
          <Badge
            colorScheme={isRestored ? "green" : "blue"}
            variant="subtle"
            fontSize="sm"
            px={2}
            borderRadius="full"
          >
            {version.label}
          </Badge>
        )}
        {version.isCurrent && (
          <Badge colorScheme="green" variant="solid" fontSize="10px" px={2} borderRadius="full">
            {t("versionHistory.currentVersion", "Current")}
          </Badge>
        )}
      </Flex>

      <Text fontSize="12px" color={textMuted} mb={6}>
        {new Date(version.createdAt).toLocaleString("fr-FR", {
          day: "numeric", month: "long", year: "numeric",
          hour: "2-digit", minute: "2-digit",
        })}
        {version.author.name && ` · ${version.author.name}`}
        {" · "}
        {version.wordCount.toLocaleString()} {t("versionHistory.words", "words")}
        {" · "}
        {version.charCount.toLocaleString()} {t("versionHistory.chars", "chars")}
      </Text>

      <Divider borderColor={border} mb={6} />

      <VersionBanner version={version} />

      {/* Content area */}
      {renderDiffHighlights ? (
        // Toggle ON + diff data exists → colored highlights, works for
        // current/restored/historical versions alike.
        <VStack align="stretch" spacing={1}>
          {version.diff.map((line, i) => (
            <DiffLineItem key={i} line={line} />
          ))}
        </VStack>
      ) : contentLoading ? (
        <ContentLoading />
      ) : hasPlainContent ? (
        // Toggle OFF (or no diff) → prefer the actually-fetched plain content
        <PlainTextContent text={plainContent!} />
      ) : hasDiff ? (
        // No separately-fetched plain content (common for historical
        // versions), but we can reconstruct clean readable text from the
        // diff by dropping deletion lines.
        <VStack align="stretch" spacing={1}>
          {version.diff
            .filter((l) => l.type !== "deletion")
            .map((line, i) => (
              <Text key={i} fontSize="14px" lineHeight={1.85} color={cleanTextColor}>
                {line.content}
              </Text>
            ))
          }
        </VStack>
      ) : (
        <Text fontSize="13px" color={textMuted}>
          {t("versionHistory.contentUnavailable", "Content unavailable for this version.")}
        </Text>
      )}
    </Box>
  );
}