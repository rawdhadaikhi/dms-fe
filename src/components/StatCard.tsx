import {
  Box,
  Flex,
  Icon,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import type { IconType } from "react-icons";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: IconType;
  accent?: string;
}

export function StatCard({ label, value, icon, accent = "brand" }: StatCardProps) {
  const bg = useColorModeValue("white", "gray.800");
  const iconBg = useColorModeValue(`${accent}.50`, `${accent}.900`);
  const iconColor = useColorModeValue(`${accent}.600`, `${accent}.200`);
  return (
    <Box
      bg={bg}
      p={5}
      borderRadius="xl"
      boxShadow="sm"
      borderWidth="1px"
      borderColor={useColorModeValue("gray.200", "gray.700")}
    >
      <Flex align="center" justify="space-between" gap={4}>
        <Box>
          <Text fontSize="sm" color="gray.500" mb={1}>
            {label}
          </Text>
          <Text fontSize="2xl" fontWeight="bold">
            {value}
          </Text>
        </Box>
        <Flex
          w="48px"
          h="48px"
          borderRadius="lg"
          bg={iconBg}
          align="center"
          justify="center"
          color={iconColor}
        >
          <Icon as={icon} boxSize={6} />
        </Flex>
      </Flex>
    </Box>
  );
}
