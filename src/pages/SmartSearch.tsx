import {
  Box,
  Flex,
  HStack,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  Button,
  Select,
  Spinner,
  Text,
  useColorModeValue,
  useToast,
  VStack,
  Heading,
  Drawer,
  DrawerBody,
  DrawerHeader,
  DrawerOverlay,
  DrawerContent,
  DrawerCloseButton,
  useDisclosure,
  IconButton,
} from "@chakra-ui/react";
import { useState, useCallback } from "react";
import { FiSearch, FiZap, FiMessageSquare, FiSidebar } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import SearchResultCard from "../components/SmartResultCard";
import SearchDetailPanel from "../components/SearchDetailPanel";
import { semanticSearch } from "../services//search.services";
import type { SearchResult } from "../types/smartSearch";

// ---------------------------------------------------------------------------
// Example hint chips shown below the search bar before the user searches
// ---------------------------------------------------------------------------
const HINT_QUERIES = [
  "What are the payment terms?",
  "Employee termination conditions",
  "Notice period clauses",
  "Data retention policy",
];

// ---------------------------------------------------------------------------
// Sort helpers
// ---------------------------------------------------------------------------
type SortKey = "relevance" | "date" | "name";

function sortResults(results: SearchResult[], key: SortKey): SearchResult[] {
  const copy = [...results];
  if (key === "relevance")
    return copy.sort((a, b) => b.relevanceScore - a.relevanceScore);
  if (key === "date")
    return copy.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  if (key === "name")
    return copy.sort((a, b) => a.documentName.localeCompare(b.documentName));
  return copy;
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------
const SmartSearch: React.FC = () => {
  const { t } = useTranslation();
  const toast = useToast();
  const { isOpen, onOpen, onClose } = useDisclosure();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [totalChunks, setTotalChunks] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("relevance");

  const [selectedResult, setSelectedResult] = useState<SearchResult | null>(
    null
  );
  const [activeChunkId, setActiveChunkId] = useState<string>("");

  const bgPage = useColorModeValue("gray.50", "gray.900");
  const cardBg = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const mutedText = useColorModeValue("gray.500", "gray.400");
  const color = useColorModeValue("blue.600", "blue.200");
  const bdColor = useColorModeValue("blue.100", "blue.700");
  const bgHover = useColorModeValue("blue.100", "blue.800");
  const bgChip = useColorModeValue("blue.300", "blue.500");

  // ---------------------------------------------------------------------------
  // Search handler
  // ---------------------------------------------------------------------------
  const handleSearch = useCallback(
    async (searchQuery: string) => {
      const trimmed = searchQuery.trim();
      if (!trimmed) return;

      setQuery(trimmed);
      setIsLoading(true);
      setHasSearched(true);
      setSelectedResult(null);

      try {
        const data = await semanticSearch(trimmed);
        setResults(data.results);
        setTotalChunks(data.totalChunks);

        if (data.results.length > 0) {
          setSelectedResult(data.results[0]);
          setActiveChunkId(data.results[0].topChunk.id);
        }
      } catch {
        toast({
          title: t("smartSearch.searchFailedTitle"),
          description: t("smartSearch.searchFailedDesc"),
          status: "error",
          duration: 4000,
          isClosable: true,
        });
      } finally {
        setIsLoading(false);
      }
    },
    [toast, t]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleSearch(query);
  };

  const handleResultClick = (result: SearchResult) => {
    setSelectedResult(result);
    setActiveChunkId(result.topChunk.id);
    // On mobile, open the drawer when a result is selected
    // onOpen();
  };

  const sortedResults = sortResults(results, sortKey);

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  const renderContent = () => {
    if (isLoading) {
      return (
        <Flex flex={1} align="center" justify="center">
          <VStack spacing={3}>
            <Spinner size="lg" color="blue.400" />
            <Text fontSize="sm" color={mutedText}>
              {t("smartSearch.loadingText")}
            </Text>
          </VStack>
        </Flex>
      );
    }

    if (hasSearched && results.length === 0) {
      return (
        <Flex flex={1} align="center" justify="center">
          <VStack spacing={2}>
            <Icon as={FiSearch} boxSize={8} color={mutedText} />
            <Text fontWeight="500">{t("smartSearch.noResultsTitle")}</Text>
            <Text fontSize="sm" color={mutedText}>
              {t("smartSearch.noResultsDesc")}
            </Text>
          </VStack>
        </Flex>
      );
    }

    if (results.length > 0) {
      return (
        <Flex flex={1} gap={4} overflow="hidden" minH={0}>
          {/* ── Left: results list ── */}
          <Flex direction="column" flex={1} minW={0} overflow="hidden">
            <Flex
              align="center"
              justify="space-between"
              mb={3}
              flexShrink={0}
              gap={2}
              flexWrap="wrap"
            >
              <Text fontSize="sm" color={mutedText}>
                <Text as="span" fontWeight="600" color="inherit">
                  {t("smartSearch.passagesMatched", { count: totalChunks })}
                </Text>{" "}
                {t("smartSearch.matchedAcross")}{" "}
                <Text as="span" fontWeight="600" color="inherit">
                  {results.length === 1
                    ? t("smartSearch.documentsMatched", { count: results.length })
                    : t("smartSearch.documentsMatchedPlural", {
                        count: results.length,
                      })}
                </Text>
              </Text>

              <Flex align="center" gap={2} flexShrink={0}>
                <Select
                  size="sm"
                  w="auto"
                  value={sortKey}
                  onChange={(e) => setSortKey(e.target.value as SortKey)}
                  borderRadius="md"
                  fontSize="sm"
                >
                  <option value="relevance">{t("smartSearch.sortRelevance")}</option>
                  <option value="date">{t("smartSearch.sortDate")}</option>
                  <option value="name">{t("smartSearch.sortName")}</option>
                </Select>

                {/* Mobile: button to open the detail panel drawer */}
                {selectedResult && (
                  <IconButton
                    display={{ base: "flex", lg: "none" }}
                    aria-label="View document details"
                    icon={<Icon as={FiSidebar} />}
                    size="sm"
                    variant="outline"
                    onClick={onOpen}
                  />
                )}
              </Flex>
            </Flex>

            <VStack align="stretch" spacing={3} overflowY="auto" flex={1} pr={1}>
              {sortedResults.map((result) => (
                <SearchResultCard
                  key={result.documentId}
                  result={result}
                  query={query}
                  isSelected={selectedResult?.documentId === result.documentId}
                  onClick={() => handleResultClick(result)}
                  onOpen={() => handleResultClick(result)}
                />
              ))}
            </VStack>
          </Flex>

          {/* ── Right: detail panel (desktop) ── */}
          {selectedResult && (
            <Box display={{ base: "none", lg: "flex" }} h="100%">
              <SearchDetailPanel
                result={selectedResult}
                activeChunkId={activeChunkId}
                onChunkSelect={setActiveChunkId}
              />
            </Box>
          )}

          {/* ── Right: detail panel (mobile drawer) ── */}
          <Drawer isOpen={isOpen} placement="bottom" onClose={onClose} size="lg">
            <DrawerOverlay />
            <DrawerContent borderTopRadius="xl" maxH="80vh">
              <DrawerCloseButton />
              <DrawerHeader fontSize="sm" fontWeight="600" pb={2}>
                {t("searchDetailsPanel.selectedDocument")}
              </DrawerHeader>
              <DrawerBody p={0} overflow="hidden">
                {selectedResult && (
                  <SearchDetailPanel
                    result={selectedResult}
                    activeChunkId={activeChunkId}
                    onChunkSelect={(id) => {
                      setActiveChunkId(id);
                      onClose();
                    }}
                  />
                )}
              </DrawerBody>
            </DrawerContent>
          </Drawer>
        </Flex>
      );
    }

    return (
      <Flex flex={1} align="center" justify="center">
        <VStack spacing={2} textAlign="center" maxW="400px">
          <Icon as={FiZap} boxSize={10} color="blue.200" />
          <Text fontWeight="500" fontSize="lg">
            {t("smartSearch.emptyTitle")}
          </Text>
          <Text fontSize="sm" color={mutedText}>
            {t("smartSearch.emptyDesc")}
          </Text>
        </VStack>
      </Flex>
    );
  };

  return (
    <Flex
      direction="column"
      h="100%"
      bg={bgPage}
      p={{ base: 3, md: 6 }}
      gap={{ base: 3, md: 5 }}
      overflow="hidden"
    >
      {/* ── Page title ── */}
      <Box>
        <Heading size={{ base: "md", md: "lg" }}>{t("smartSearch.pageTitle")}</Heading>
        <Text fontSize="sm" color={mutedText} pt="2px">
          {t("smartSearch.pageSubtitle")}
        </Text>
      </Box>

      {/* ── Search bar card ── */}
      <Box
        bg={cardBg}
        border="1px solid"
        borderColor={borderColor}
        borderRadius="lg"
        p={{ base: 3, md: 5 }}
        flexShrink={0}
      >
        <Flex gap={2} direction={{ base: "column", sm: "row" }}>
          <InputGroup>
            <InputLeftElement pointerEvents="none">
              <Icon as={FiSearch} color={mutedText} />
            </InputLeftElement>
            <Input
              placeholder={t("smartSearch.searchPlaceholder")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              focusBorderColor="blue.400"
              fontSize="sm"
            />
          </InputGroup>

          <Button
            leftIcon={<Icon as={FiZap} />}
            onClick={() => handleSearch(query)}
            isLoading={isLoading}
            loadingText={t("smartSearch.searchingBtn")}
            flexShrink={0}
            px={6}
            w={{ base: "full", sm: "auto" }}
          >
            {t("smartSearch.searchBtn")}
          </Button>
        </Flex>

        {/* Hint chips */}
        <HStack mt={4} spacing={2} flexWrap="wrap" align="center">
          <Text fontSize="xs" color={mutedText} fontWeight="500">
            {t("smartSearch.tryAsking")}
          </Text>

          {HINT_QUERIES.map((hint) => (
            <HStack
              key={hint}
              as="button"
              spacing={1.5}
              px={3}
              py={1.5}
              borderRadius="full"
              bg={bgPage}
              color={color}
              border="1px solid"
              borderColor={bdColor}
              fontSize="xs"
              fontWeight="500"
              cursor="pointer"
              transition="all 0.15s"
              _hover={{
                bg: bgHover,
                borderColor: bgChip,
                transform: "translateY(-1px)",
                boxShadow: "sm",
              }}
              onClick={() => {
                setQuery(hint);
                handleSearch(hint);
              }}
            >
              <Icon as={FiMessageSquare} boxSize={3} />
              <Text>{hint}</Text>
            </HStack>
          ))}
        </HStack>
      </Box>

      {/* ── Results area ── */}
      {renderContent()}
    </Flex>
  );
};

export default SmartSearch;