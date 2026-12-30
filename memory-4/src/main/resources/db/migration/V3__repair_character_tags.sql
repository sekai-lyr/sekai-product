UPDATE sekai_Draw_lots_character
SET tags = CASE role_type
    WHEN 'adventurer' THEN 'brave, courage, fast'
    WHEN 'assassin' THEN 'dark, fast, mask'
    WHEN 'detective' THEN 'detective, logic, calm'
    WHEN 'swordsman' THEN 'sword, discipline, fast'
    WHEN 'guardian' THEN 'loyal, knight, courage'
    WHEN 'mage' THEN 'mystery, time, calm'
    WHEN 'pilot' THEN 'pilot, fast, courage'
    WHEN 'antihero' THEN 'dark, rebellion, powerful'
    WHEN 'inventor' THEN 'clever, strategy, growth'
    WHEN 'leader' THEN 'leader, confident, strategy'
    WHEN 'alchemist' THEN 'clever, mystery, discipline'
    WHEN 'strategist' THEN 'strategy, clever, logic'
    WHEN 'support' THEN 'kind, healing, partner'
    WHEN 'main' THEN 'brave, hope, growth'
    ELSE 'brave, hope, growth'
END
WHERE LOCATE('?', tags) > 0;
