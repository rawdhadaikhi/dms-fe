import { HStack } from "@chakra-ui/react";
import type { BoxProps } from "@chakra-ui/react";
import { motion } from "framer-motion";

const MotionBox = motion.div;

type Props = {
  size?: number;
  color?: string;
  spacing?: number;
  duration?: number;
} & BoxProps;

export function AIThinkingDots({
  size = 10,
  color = "brand.500",
  spacing = 2,
  duration = 1,
  ...rest
}: Props) {
  return (
    <HStack spacing={spacing} {...rest}>
      {[0, 1, 2].map((i) => (
        <MotionBox
          key={i}
          style={{
            width: size,
            height: size,
            borderRadius: "50%",
            backgroundColor: "var(--chakra-colors-" + color.replace(".", "-") + ")",
          }}
          animate={{
            scale: [1, 1.5, 1],
            opacity: [0.5, 1, 0.5],
          }}
          transition={{
            duration,
            repeat: Infinity,
            delay: i * 0.2,
            ease: "easeInOut",
          }}
        />
      ))}
    </HStack>
  );
}