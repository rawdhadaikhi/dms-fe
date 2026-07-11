// components/VersionHistory/VersionGroupSection.tsx
import {
  Box, Flex, Text, VStack, Collapse,
  useDisclosure, useColorModeValue,
} from "@chakra-ui/react";
import { ChevronDownIcon, ChevronRightIcon } from "@chakra-ui/icons";
import type { VersionGroup } from "../../hooks/useVersionHistory";
import VersionRow from "./VersionRow";
import { useAuth } from "../../context/AuthContext";

interface VersionGroupSectionProps {
  group:      VersionGroup;
  selectedId: string;
  restoredId: string | null;
  onSelect:   (id: string) => void;
  onRestore:  (id: string) => void;
  onDelete:   (id: string) => void;
  onRename:   (id: string, label: string) => void;
}
export default function VersionGroupSection({
  group,
  selectedId,
  restoredId,
  onSelect,
  onRestore,
  onDelete,
  onRename,
}: VersionGroupSectionProps) {
  const { isOpen, onToggle } = useDisclosure({ defaultIsOpen: true });
  const labelColor = useColorModeValue("gray.400", "gray.500");
  const lineColor  = useColorModeValue("gray.200", "gray.700");
  const { userId } = useAuth();

  return (
    <Box mb={1}>
      <Flex
        align="center"
        gap={1.5}
        px={3}
        py={1}
        cursor="pointer"
        userSelect="none"
        onClick={onToggle}
        _hover={{ opacity: 0.8 }}
        role="button"
        aria-expanded={isOpen}
      >
        {isOpen
          ? <ChevronDownIcon  boxSize="10px" color={labelColor} />
          : <ChevronRightIcon boxSize="10px" color={labelColor} />
        }
        <Text
          fontSize="10px"
          fontWeight="500"
          color={labelColor}
          textTransform="uppercase"
          letterSpacing="0.07em"
        >
          {group.label}
        </Text>
        <Box flex={1} h="0.5px" bg={lineColor} />
      </Flex>

      <Collapse in={isOpen} animateOpacity>
        <VStack spacing="2px" align="stretch" px={1} pb={1}>
          {group.versions.map((v) => (
            <VersionRow
              key={v._id}
              version={v}
              isSelected={selectedId === v._id}
              isRestored={restoredId === v._id}
              onSelect={() => onSelect(v._id)}
              onRestore={() => onRestore(v._id)}
              onDelete={() => onDelete(v._id)}
              onRename={(label) => onRename(v._id, label)}
              currentUserId={userId}
            />
          ))}
        </VStack>
      </Collapse>
    </Box>
  );
}