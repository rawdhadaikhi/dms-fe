import { useState } from "react";
import type { MouseEvent } from "react";
import {
  Box,
  Flex,
  HStack,
  Badge,
  Text,
  Icon,
  IconButton,
  useColorModeValue,
  AspectRatio,
  Image,
  Skeleton,
} from "@chakra-ui/react";
import { DeleteIcon, EditIcon } from "@chakra-ui/icons";
import { FiFile, FiFileText, FiMail } from "react-icons/fi";
import type { IconType } from "react-icons";
import { useTranslation } from "react-i18next";
import type { DocumentSummary } from "../types/api";
import { documentsService } from "../services/documents.services.ts";

const statusColor: Record<string, string> = {
  analyzed: "green",
  to_verify: "yellow",
  failed: "red",
  processing: "blue",
  uploaded: "gray",
};

function iconFor(format: string): IconType {
  switch (format.toLowerCase()) {
    case "eml":
    case "msg":
      return FiMail;
    case "txt":
    case "docx":
      return FiFileText;
    default:
      return FiFile;
  }
}

function gradientFor(format: string): string {
  switch (format.toLowerCase()) {
    case "pdf":
      return "linear(to-br, red.400, red.600)";
    case "docx":
      return "linear(to-br, blue.400, blue.600)";
    case "txt":
      return "linear(to-br, gray.400, gray.600)";
    case "eml":
    case "msg":
      return "linear(to-br, purple.400, purple.600)";
    default:
      return "linear(to-br, brand.400, brand.600)";
  }
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

interface Props {
  doc: DocumentSummary;
  onView: () => void;
  onDelete?: () => void;
}

export function DocumentCard({ doc, onView, onDelete }: Props) {
  const { t, i18n } = useTranslation();
  const cardBg = useColorModeValue("white", "gray.800");
  const border = useColorModeValue("gray.200", "gray.700");
  const placeholderBg = useColorModeValue("gray.50", "gray.900");
  const hoverShadow = useColorModeValue("lg", "dark-lg");
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const canThumbnail = doc.format.toLowerCase() === "pdf";
  const thumbUrl = canThumbnail ? documentsService.thumbnailUrl(doc.id, 480) : null;
  const showImage = canThumbnail && !imgError;
  const fmtDate = new Date(doc.uploadDate).toLocaleDateString(i18n.language, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  // helper to stop propagation before calling handler
  const callAndStop = (e: MouseEvent, fn?: () => void) => {
    e.stopPropagation();
    e.preventDefault();
    fn && fn();
  };

  return (
    <Box
      onClick={onView}
      bg={cardBg}
      borderWidth="1px"
      borderColor={border}
      borderRadius="xl"
      overflow="hidden"
      transition="all 0.2s"
      _hover={{ transform: "translateY(-2px)", boxShadow: hoverShadow }}
      display="flex"
      flexDirection="column"
    >
      <AspectRatio ratio={4 / 3}>
        {showImage ? (
          <Box position="relative" bg={placeholderBg}>
            {!imgLoaded && <Skeleton h="full" w="full" />}
            <Image
              src={thumbUrl ?? ""}
              alt={doc.docName}
              objectFit="cover"
              objectPosition="top"
              w="full"
              h="full"
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgError(true)}
              opacity={imgLoaded ? 1 : 0}
              transition="opacity 0.2s"
            />
          </Box>
        ) : (
          <Flex
            bgGradient={gradientFor(doc.format)}
            align="center"
            justify="center"
            color="whiteAlpha.900"
            direction="column"
            gap={2}
          >
            <Icon as={iconFor(doc.format)} boxSize={16} opacity={0.9} />
            <Badge colorScheme="whiteAlpha" color="white" fontSize="sm" variant="solid">
              {doc.format.toUpperCase()}
            </Badge>
          </Flex>
        )}
      </AspectRatio>
      <Box p={4} flex="1" display="flex" flexDirection="column">
        <Text fontWeight="semibold" noOfLines={2} title={doc.docName} mb={2} minH="48px">
          {doc.docName}
        </Text>
        <HStack spacing={2} mb={3} flexWrap="wrap">
          <Badge colorScheme={statusColor[doc.status] ?? "gray"}>{doc.status}</Badge>
          {doc.type && (
            <Badge colorScheme="purple" variant="subtle">
              {doc.type}
            </Badge>
          )}
          {doc.languageCode && (
            <Badge colorScheme="teal" variant="subtle">
              {doc.languageCode.toUpperCase()}
            </Badge>
          )}
        </HStack>
        <Flex fontSize="xs" color="gray.500" justify="space-between" mb={3}>
          <Text>{formatBytes(doc.size)}</Text>
          <Text>{fmtDate}</Text>
        </Flex>
        <HStack mt="auto" justify="flex-end" spacing={1}>
          <IconButton
            aria-label={t("documents.details")}
            title={t("documents.details")}
            size="sm"
            variant="ghost"
            icon={<EditIcon />}
            onClick={(e: MouseEvent) => callAndStop(e, onView)}
          />
          {onDelete && (
            <IconButton
              aria-label={t("common.delete")}
              title={t("common.delete")}
              size="sm"
              variant="ghost"
              colorScheme="red"
              icon={<DeleteIcon />}
              onClick={(e: MouseEvent) => callAndStop(e, onDelete)}
            />
          )}
        </HStack>
      </Box>
    </Box>
  );
}