// components/VersionHistory/DocumentDiffPreview.tsx
import {
  Box, Text, VStack, Divider, Flex, Badge, Spinner,
  useColorModeValue,
} from "@chakra-ui/react";
import type { VersionDetail, DiffLine } from "../../types/versionHistory";

// ── Diff line renderer ────────────────────────────────────────────────────────

function DiffLineItem({ line }: { line: DiffLine }) {
  const addBg    = useColorModeValue("green.50",  "green.900");
  const addColor = useColorModeValue("green.700", "green.300");
  const delColor = useColorModeValue("red.500",   "red.300");
  const modBg    = useColorModeValue("orange.50", "orange.900");
  const modColor = useColorModeValue("orange.700","orange.300");
  const textColor= useColorModeValue("gray.700",  "gray.300");

  if (line.type === "addition") {
    return (
      <Text fontSize="14px" lineHeight={1.85}>
        <Box as="span" bg={addBg} color={addColor} borderRadius="sm" px="2px">
          {line.content}
        </Box>
      </Text>
    );
  }
  if (line.type === "deletion") {
    return (
      <Text fontSize="14px" lineHeight={1.85}>
        <Box as="span" color={delColor} textDecoration="line-through">
          {line.content}
        </Box>
      </Text>
    );
  }
  if (line.type === "modification") {
    return (
      <Text fontSize="14px" lineHeight={1.85}>
        {line.oldContent && (
          <Box as="span" color={delColor} textDecoration="line-through" mr={1}>
            {line.oldContent}
          </Box>
        )}
        {" "}
        <Box as="span" bg={modBg} color={modColor} borderRadius="sm" px="2px">
          {line.content}
        </Box>
      </Text>
    );
  }
  return (
    <Text fontSize="14px" lineHeight={1.85} color={textColor}>
      {line.content}
    </Text>
  );
}

// ── Version banner ────────────────────────────────────────────────────────────

function VersionBanner({ version }: { version: VersionDetail }) {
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
          ? `${version.label} — this version is now current.`
          : `Viewing version ${version.versionNumber}${version.label ? ` — ${version.label}` : ""}. Read-only snapshot.`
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
  const color = useColorModeValue("gray.400", "gray.500");
  return (
    <Flex align="center" justify="center" py={12} gap={3}>
      <Spinner size="sm" color="blue.400" />
      <Text fontSize="13px" color={color}>Loading content...</Text>
    </Flex>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyState() {
  const color = useColorModeValue("gray.400", "gray.500");
  return (
    <Flex align="center" justify="center" minH="400px">
      <Text fontSize="sm" color={color}>
        Select a version to preview its content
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
  const pageBg      = useColorModeValue("white",    "gray.800");
  const border      = useColorModeValue("gray.200", "gray.700");
  const textPrimary = useColorModeValue("gray.800", "gray.100");
  const textMuted   = useColorModeValue("gray.500", "gray.400");
  // ✅ Hoisted — no longer inside .map()
  const cleanTextColor = useColorModeValue("gray.700", "gray.300");

  if (!version) return <EmptyState />;

  const hasPlainContent = !!plainContent;
  const hasDiff         = version.diff.length > 0;
  const isRestored      = (version.label ?? "").startsWith("Restored from");

  const showPlainText       = version.isCurrent || isRestored || !hasDiff;
  const renderDiffHighlights = !showPlainText && showDiff && hasDiff;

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
            Current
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
        {version.wordCount.toLocaleString()} words
        {" · "}
        {version.charCount.toLocaleString()} chars
      </Text>

      <Divider borderColor={border} mb={6} />

      <VersionBanner version={version} />

      {/* Content area */}
      {showPlainText ? (
        contentLoading ? (
          <ContentLoading />
        ) : hasPlainContent ? (
          <PlainTextContent text={plainContent!} />
        ) : (
          <Text fontSize="13px" color={textMuted}>
            Content unavailable for this version.
          </Text>
        )
      ) : renderDiffHighlights ? (
        // Diff view — with highlights
        <VStack align="stretch" spacing={1}>
          {version.diff.map((line, i) => (
            <DiffLineItem key={i} line={line} />
          ))}
        </VStack>
      ) : (
        // Clean view — historical, diff off, non-deletion lines only
        <VStack align="stretch" spacing={1}>
          {version.diff
            .filter((l) => l.type !== "deletion")
            .map((line, i) => (
              // ✅ Uses hoisted cleanTextColor — no Hook inside map
              <Text key={i} fontSize="14px" lineHeight={1.85} color={cleanTextColor}>
                {line.content}
              </Text>
            ))
          }
        </VStack>
      )}
    </Box>
  );
}