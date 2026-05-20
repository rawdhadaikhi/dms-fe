import {
  Badge,
  Box,
  Flex,
  HStack,
  Icon,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import { FiCalendar, FiFileText, FiHardDrive } from "react-icons/fi";
import { useTranslation } from "react-i18next";

interface DocumentMetaProps {
  name: string;
  type: string;
  language: string;
  fileSize: string;
  uploadedAt: string;
}

/** Lightweight read-only metadata display — used in SearchDetailPanel. */
const DocumentMeta: React.FC<DocumentMetaProps> = ({
  name,
  type,
  language,
  fileSize,
  uploadedAt,
}) => {
  const { t } = useTranslation();

  const labelColor = useColorModeValue("gray.500", "gray.400");
  const valueColor = useColorModeValue("gray.800", "gray.100");

  return (
    <Box>
      {/* Document name */}
      <HStack spacing={2} mb={3}>
        <Icon as={FiFileText} color="blue.500" boxSize={4} flexShrink={0} />
        <Text fontSize="sm" fontWeight="600" color={valueColor} noOfLines={2}>
          {name}
        </Text>
      </HStack>

      {/* Type + language badges */}
      <HStack spacing={2} mb={4} flexWrap="wrap">
        <Badge colorScheme="blue" borderRadius="full" fontSize="10px" px={2}>
          {type}
        </Badge>
        <Badge colorScheme="purple" borderRadius="full" fontSize="10px" px={2}>
          {language}
        </Badge>
      </HStack>

      {/* Size + date */}
      <Flex direction="column" gap={2}>
        <HStack spacing={2}>
          <Icon as={FiHardDrive} boxSize={3.5} color={labelColor} />
          <Text fontSize="xs" color={labelColor}>
            {t("documentMeta.size")}
          </Text>
          <Text fontSize="xs" fontWeight="500" color={valueColor} ml="auto">
            {fileSize}
          </Text>
        </HStack>

        <HStack spacing={2}>
          <Icon as={FiCalendar} boxSize={3.5} color={labelColor} />
          <Text fontSize="xs" color={labelColor}>
            {t("documentMeta.uploaded")}
          </Text>
          <Text fontSize="xs" fontWeight="500" color={valueColor} ml="auto">
            {uploadedAt}
          </Text>
        </HStack>
      </Flex>
    </Box>
  );
};

export default DocumentMeta;