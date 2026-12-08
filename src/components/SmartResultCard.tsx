import {
    Box,
    Flex,
    Icon,
    Link,
    Tag,
    Text,
    useColorModeValue,
  } from "@chakra-ui/react";
  import { FiExternalLink, FiFileText } from "react-icons/fi";
  import type { SearchResult } from "../types/smartSearch";
  import { useTranslation } from "react-i18next";
  
  interface Props {
    result: SearchResult;
    query: string;
    isSelected: boolean;
    onClick: () => void;
    onOpen: () => void;
  }
  
  /** Colour-codes the relevance badge: green ≥ 80, yellow ≥ 60, red below. */
  function relevanceScheme(score: number): string {
    if (score >= 80) return "green";
    if (score >= 60) return "yellow";
    return "red";
  }
  
  const SearchResultCard: React.FC<Props> = ({
    result,
    isSelected,
    onClick,
    onOpen,
  }) => {
    const { t } = useTranslation();
  
    const {
      topChunk,
      documentName,
      documentType,
      language,
      uploadedAt,
      relevanceScore,
    } = result;
  
    if (!topChunk) return null;
  
    const cardBg = useColorModeValue("white", "gray.800");
    const isSelectedBg = useColorModeValue("gray.200", "gray.700");
    const borderColor = isSelected
      ? "blue.400"
      : isSelectedBg
    const subtitleColor = useColorModeValue("gray.500", "gray.400");
    const snippetColor = useColorModeValue("gray.600", "gray.300");
  
    const extraCount = result.allChunks.length - 1;
  
    return (
      <Box
        as="button"
        type="button"
        bg={cardBg}
        border="1.5px solid"
        borderColor={borderColor}
        borderRadius="lg"
        p={4}
        cursor="pointer"
        onClick={onClick}
        transition="border-color 0.15s"
        _hover={{ borderColor: "blue.300" }}
        aria-pressed={isSelected}
        textAlign="left"
        w="100%"
      >
        {/* ── Top row: icon + doc name + relevance badge ── */}
        <Flex align="center" gap={3} mb={3}>
          <Flex
            align="center"
            justify="center"
            w={8}
            h={8}
            bg={useColorModeValue("blue.50", "blue.900")}
            borderRadius="md"
            flexShrink={0}
          >
            <Icon as={FiFileText} color="blue.500" boxSize={4} />
          </Flex>
  
          <Box flex={1} minW={0}>
            <Text fontWeight="500" fontSize="sm" noOfLines={1}>
              {documentName}
            </Text>
            <Text fontSize="xs" color={subtitleColor} mt="1px">
              {documentType} · {language} · {uploadedAt}
            </Text>
          </Box>
  
          <Tag
            size="sm"
            colorScheme={relevanceScheme(relevanceScore)}
            borderRadius="full"
            fontWeight="600"
            flexShrink={0}
          >
            {t("smartResultCard.matchLabel", { score: relevanceScore })}
          </Tag>
        </Flex>
  
        {/* ── Snippet ── */}
        <Text
          as="div"
          fontSize="sm"
          color={snippetColor}
          lineHeight="1.6"
          mb={3}
          dangerouslySetInnerHTML={{
            __html: `…${topChunk.snippet}…`,
          }}
          sx={{
            mark: {
              bg: "yellow.200",
              color: "yellow.900",
              borderRadius: "2px",
              px: "2px",
            },
            _dark: {
              mark: {
                bg: "yellow.700",
                color: "yellow.100",
              },
            },
          }}
        />
  
        {/* ── Footer: location tags + open link ── */}
        <Flex align="center" gap={2} flexWrap="wrap">
          <Tag size="sm" variant="subtle" colorScheme="gray" borderRadius="full">
            {t("smartResultCard.chunkLabel", { page: topChunk.page })}
          </Tag>
  
          {/* Show how many more chunks match */}
          {extraCount > 0 && (
            <Tag size="sm" variant="subtle" colorScheme="blue" borderRadius="full">
              {extraCount === 1
                ? t("smartResultCard.morePassage", { count: extraCount })
                : t("smartResultCard.morePassages", { count: extraCount })}
            </Tag>
          )}
  
          <Link
            ml="auto"
            fontSize="xs"
            color="blue.500"
            display="flex"
            alignItems="center"
            gap={1}
            _hover={{ textDecoration: "underline" }}
            onClick={(e) => {
              e.stopPropagation();
              onOpen();
            }}
          >
            <Icon as={FiExternalLink} boxSize={3} />
            {t("smartResultCard.openInDocument")}
          </Link>
        </Flex>
      </Box>
    );
  };
  
  export default SearchResultCard;