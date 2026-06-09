// components/VersionHistory/VersionChangeBadges.tsx
// Small colored chips showing additions / deletions / modifications count.

import { HStack, Tag, TagLabel } from "@chakra-ui/react";
import type { VersionChangeCount } from "../../types/versionHistory";

interface VersionChangeBadgesProps {
  changeCount: VersionChangeCount;
}

export default function VersionChangeBadges({ changeCount }: VersionChangeBadgesProps) {
  const { additions, deletions, modifications } = changeCount;

  return (
    <HStack spacing={1} mt={1.5}>
      {additions > 0 && (
        <Tag
          size="sm"
          variant="subtle"
          colorScheme="green"
          borderRadius="full"
          fontSize="10px"
          px={2}
          py={0}
          h="18px"
        >
          <TagLabel>+{additions}</TagLabel>
        </Tag>
      )}
      {deletions > 0 && (
        <Tag
          size="sm"
          variant="subtle"
          colorScheme="red"
          borderRadius="full"
          fontSize="10px"
          px={2}
          py={0}
          h="18px"
        >
          <TagLabel>−{deletions}</TagLabel>
        </Tag>
      )}
      {modifications > 0 && (
        <Tag
          size="sm"
          variant="subtle"
          colorScheme="orange"
          borderRadius="full"
          fontSize="10px"
          px={2}
          py={0}
          h="18px"
        >
          <TagLabel>~{modifications}</TagLabel>
        </Tag>
      )}
    </HStack>
  );
}