import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';

export default function TypingText({ text = '', speed = 60, className = '' }) {
  const [visible, setVisible] = useState('');

  useEffect(() => {
    let index = 0;
    setVisible('');
    const id = setInterval(() => {
      index += 1;
      setVisible(text.slice(0, index));
      if (index >= text.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [text, speed]);

  return <Text className={className}>{visible}</Text>;
}


