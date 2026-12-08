import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Text,
  VStack,
  HStack,
  Box,
  Badge,
  Icon,
  Divider,
  Spinner,
  CircularProgress,
  CircularProgressLabel,
  useColorModeValue,
} from "@chakra-ui/react";
import {
  FiAlertTriangle,
  FiFile,
  FiFilePlus,
  FiGitBranch,
  FiUser,
  FiCalendar,
  FiInfo,
} from "react-icons/fi";
import { useTranslation } from "react-i18next";
import type { SimilarityMatch } from "../types/api";

type Props = {
  isOpen: boolean;
  matches: SimilarityMatch[];
  loading: boolean;
  onNewDocument: () => void;
  onNewVersion: (documentId: string) => void;
  onCancel: () => void;
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return null;
  }
}

function similarityScheme(v: number): string {
  if (v >= 90) return "red";
  if (v >= 80) return "orange";
  return "yellow";
}

// ── Similarity ring (unchanged) ───────────────────────────────────────────────

function SimilarityRing({ value }: { value: number }) {
  const color =
    value >= 90 ? "red.400" : value >= 80 ? "orange.400" : "yellow.400";
  return (
    <CircularProgress value={value} color={color} size="52px" thickness="10px">
      <CircularProgressLabel fontWeight="bold" fontSize="xs">
        {value}%
      </CircularProgressLabel>
    </CircularProgress>
  );
}

// ── Match card ────────────────────────────────────────────────────────────────

function MatchCard({
  match,
  onNewVersion,
}: {
  match: SimilarityMatch;
  onNewVersion: (id: string) => void;
}) {
  const bg = useColorModeValue("gray.50", "gray.700");
  const border = useColorModeValue("gray.200", "gray.600");
  const divider = useColorModeValue("gray.100", "gray.600");
  const footerBg = useColorModeValue("white", "gray.750");
  const hintColor = useColorModeValue("gray.400", "gray.500");
  const { t } = useTranslation();

  const formattedDate = formatDate(match.lastModified);

  return (
    <Box
      bg={bg}
      borderWidth="1px"
      borderColor={border}
      borderRadius="lg"
      overflow="hidden"
    >
      {/* ── Top: existing info + new meta ── */}
      <HStack spacing={4} align="center" p={4} pb={3}>
        <SimilarityRing value={match.similarity} />

        <Box flex="1" minW={0}>
          {/* Filename row — unchanged */}
          <HStack spacing={2} mb={1}>
            <Icon as={FiFile} color="gray.400" boxSize={4} />
            <Text fontWeight="semibold" fontSize="sm" isTruncated>
              {match.displayTitle || match.docName}
            </Text>
          </HStack>

          {/* Original badge + version */}
          <HStack spacing={2} flexWrap="wrap">
            <Badge
              colorScheme={similarityScheme(match.similarity)}
              fontSize="xs"
              variant="subtle"
            >
              {match.similarity >= 90
                ? t("similarity.veryHigh", "Very high similarity")
                : t("similarity.high", "High similarity")}
            </Badge>

            {match.versionNumber && (
              <HStack spacing="3px">
                <Icon as={FiGitBranch} boxSize="10px" color="gray.400" />
                <Text fontSize="xs" color="gray.500">
                  v{match.versionNumber}
                </Text>
              </HStack>
            )}

            {/* NEW: owner */}
            {match.uploadedBy && (
              <HStack spacing="3px">
                <Icon as={FiUser} boxSize="10px" color="gray.400" />
                <Text fontSize="xs" color="gray.500">
                  {match.uploadedBy}
                </Text>
              </HStack>
            )}

            {/* NEW: last modified */}
            {formattedDate && (
              <HStack spacing="3px">
                <Icon as={FiCalendar} boxSize="10px" color="gray.400" />
                <Text fontSize="xs" color="gray.500">
                  {formattedDate}
                </Text>
              </HStack>
            )}
          </HStack>
        </Box>
      </HStack>

      {/* ── Divider ── */}
      <Box h="1px" bg={divider} />

      {/* ── Footer: hint + action ── */}
      <HStack
        justify="space-between"
        align="center"
        px={4}
        py={2}
        bg={footerBg}
      >
        <HStack spacing={1}>
          <Icon as={FiInfo} boxSize="11px" color={hintColor} />
          <Text fontSize="xs" color={hintColor}>
            {t(
              "similarity.versionHint",
              "You'll be taken to the version history to upload"
            )}
          </Text>
        </HStack>

        <Button
          size="sm"
          leftIcon={<Icon as={FiGitBranch} />}
          colorScheme="brand"
          variant="outline"
          flexShrink={0}
          isDisabled={match.similarity >= 100}
          onClick={() => onNewVersion(match.documentId)}
          title={match.similarity >= 100 ? t("similarity.identicalContent", "Content is identical — no new version needed") : undefined}
        >
          {t("similarity.addVersion", "Add as new version")} →
        </Button>
      </HStack>
    </Box>
  );
}

// ── Main modal (structure unchanged) ─────────────────────────────────────────

export function SimilarDocumentModal({
  isOpen,
  matches,
  loading,
  onNewDocument,
  onNewVersion,
  onCancel,
}: Props) {
  const { t } = useTranslation();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      isCentered
      size="lg"
      closeOnOverlayClick={false}
    >
      <ModalOverlay backdropFilter="blur(4px)" />
      <ModalContent>
        {/* ── Header — unchanged ── */}
        <ModalHeader borderBottomWidth="1px">
          <HStack spacing={3}>
            <Icon
              as={FiAlertTriangle}
              boxSize={5}
              color={loading ? "blue.400" : "orange.400"}
            />
            <Text fontWeight="bold">
              {loading
                ? t("similarity.checking", "Checking for similar documents…")
                : t("similarity.foundTitle", "Similar documents found")}
            </Text>
          </HStack>
        </ModalHeader>

        {/* ── Body ── */}
        <ModalBody py={6}>
          {loading ? (
            <VStack spacing={4} py={6}>
              <Spinner size="lg" color="brand.500" />
              <Text color="gray.500" fontSize="sm" textAlign="center">
                {t(
                  "similarity.checkingDesc",
                  "Comparing your document against the library…"
                )}
              </Text>
            </VStack>
          ) : (
            <VStack spacing={4} align="stretch">
              {/* Info banner — unchanged */}
              <Box
                bg="orange.50"
                _dark={{ bg: "orange.900" }}
                borderRadius="lg"
                p={4}
                borderLeft="4px solid"
                borderColor="orange.400"
              >
                <Text fontSize="sm" lineHeight="tall">
                  {t(
                    "similarity.description",
                    "Your document is very similar to {{count}} existing document(s). You can save it as a brand-new document, or add it as a new version of one of the matches below.",
                    { count: matches.length }
                  )}
                </Text>
              </Box>

              <Divider />

              {/* Match cards */}
              <VStack spacing={3} align="stretch">
                {matches.map((m) => (
                  <MatchCard
                    key={m.documentId}
                    match={m}
                    onNewVersion={onNewVersion}
                  />
                ))}
              </VStack>
            </VStack>
          )}
        </ModalBody>

        {/* ── Footer — unchanged ── */}
        {!loading && (
          <ModalFooter borderTopWidth="1px" gap={2} flexWrap="wrap">
            <Button variant="ghost" onClick={onCancel} size="sm">
              {t("common.cancel")}
            </Button>
            <Box flex="1" />
            <Button
              leftIcon={<Icon as={FiFilePlus} />}
              colorScheme="brand"
              onClick={onNewDocument}
              size="sm"
            >
              {t("similarity.saveNewDocument", "Save as new document")}
            </Button>
          </ModalFooter>
        )}
      </ModalContent>
    </Modal>
  );
}