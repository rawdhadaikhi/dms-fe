import {
    Box,
    Button,
    Divider,
    Flex,
    Icon,
    Text,
    useColorModeValue,
    VStack,
  } from "@chakra-ui/react";
  import { FiArrowRight, FiLayers } from "react-icons/fi";
  import { useNavigate } from "react-router-dom";
  import { useTranslation } from "react-i18next";
  import type { SearchChunk, SearchResult } from "../types/smartSearch";
  import DocumentMeta from "./DocumentMeta";
  
  interface Props {
    result: SearchResult;
    /** The chunk the user is currently viewing (highlighted in the list). */
    activeChunkId: string;
    onChunkSelect: (chunkId: string) => void;
  }
  
  const SearchDetailPanel: React.FC<Props> = ({
    result,
    activeChunkId,
    onChunkSelect,
  }) => {
    const navigate = useNavigate();
    const { t } = useTranslation();
  
    const panelBg = useColorModeValue("white", "gray.800");
    const borderColor = useColorModeValue("gray.200", "gray.700");
    const sectionLabelColor = useColorModeValue("gray.500", "gray.400");
    const chunkActiveBg = useColorModeValue("blue.50", "blue.900");
    const chunkActiveBorder = useColorModeValue("blue.200", "blue.600");
    const chunkActiveText = useColorModeValue("blue.700", "blue.200");
    const chunkHoverBg = useColorModeValue("gray.50", "gray.700");
  
    const handleOpenDocument = () => {
      navigate(`/documents/${result.documentId}`, {
        state: { highlightChunkId: activeChunkId },
      });
    };
  
    const chunkCount = result.allChunks.length;
  
    return (
      <Flex
        direction="column"
        bg={panelBg}
        border="1px solid"
        borderColor={borderColor}
        borderRadius="lg"
        overflow="hidden"
        h="100%"
        flexShrink={0}
        w={{ base: "full", lg: "260px" }}
      >
        {/* ── Document metadata ── */}
        <Box p={4} borderBottom="1px solid" borderColor={borderColor}>
          <Text
            fontSize="xs"
            fontWeight="500"
            color={sectionLabelColor}
            textTransform="uppercase"
            letterSpacing="0.06em"
            mb={3}
            display="flex"
            alignItems="center"
            gap={1}
          >
            <Icon as={FiLayers} boxSize={3} />
            {t("searchDetailsPanel.selectedDocument")}
          </Text>
  
          <DocumentMeta
            name={
              result.documentName !== "string"
                ? result.documentName
                : t("searchDetailsPanel.untitled")
            }
            type={
              result.documentType !== "string"
                ? result.documentType
                : t("searchDetailsPanel.defaultType")
            }
            language={result.language !== "string" ? result.language : ""}
            fileSize={result.fileSize}
            uploadedAt={result.uploadedAt !== "string" ? result.uploadedAt : ""}
          />
        </Box>
  
        {/* ── Matched passages list ── */}
        <Box flex={1} overflowY="auto" p={4}>
          <Text
            fontSize="xs"
            fontWeight="500"
            color={sectionLabelColor}
            textTransform="uppercase"
            letterSpacing="0.06em"
            mb={3}
          >
            {chunkCount === 1
              ? t("searchDetailsPanel.matchingPassage", { count: chunkCount })
              : t("searchDetailsPanel.matchingPassages", { count: chunkCount })}
          </Text>
  
          <VStack align="stretch" spacing={2}>
            {result.allChunks.map((chunk: SearchChunk) => {
              const isActive = chunk.id === activeChunkId;
  
              return (
                <Box
                  key={chunk.id}
                  p={2}
                  borderRadius="md"
                  border="1px solid"
                  borderColor={isActive ? chunkActiveBorder : "transparent"}
                  bg={isActive ? chunkActiveBg : "transparent"}
                  cursor="pointer"
                  fontSize="xs"
                  color={isActive ? chunkActiveText : sectionLabelColor}
                  lineHeight="1.5"
                  _hover={{ bg: isActive ? chunkActiveBg : chunkHoverBg }}
                  transition="background 0.1s"
                  onClick={() => onChunkSelect(chunk.id)}
                >
                  <Text fontWeight="500" mb="1px">
                    {chunk.section} · {t("searchDetailsPanel.pageLabel")}{" "}
                    {chunk.page}
                  </Text>
  
                  <Box
                    as="span"
                    noOfLines={2}
                    dangerouslySetInnerHTML={{
                      __html: `${chunk.sectionTitle} — ${chunk.snippet}`,
                    }}
                    sx={{
                      mark: {
                        bg: "yellow.200",
                        color: "yellow.900",
                        borderRadius: "2px",
                        px: "2px",
                      },
                    }}
                  />
                </Box>
              );
            })}
          </VStack>
        </Box>
  
        <Divider />
  
        {/* ── CTA ── */}
        <Box p={4}>
          <Button
            w="full"
            colorScheme="blue"
            size="sm"
            rightIcon={<Icon as={FiArrowRight} />}
            onClick={handleOpenDocument}
          >
            {t("searchDetailsPanel.openDocumentDetails")}
          </Button>
        </Box>
      </Flex>
    );
  };
  
  export default SearchDetailPanel;